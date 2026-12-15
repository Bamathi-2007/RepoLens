jest.mock("../services/githubImportService", () => {
    const actual = jest.requireActual("../services/githubImportService");
    return { ...actual, importPublicRepository: jest.fn() };
});

const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../server");
const Repo = require("../models/Repo");
const Note = require("../models/Note");
const github = require("../services/githubImportService");

function createSession(withTransaction) {
    return {
        withTransaction: jest.fn(withTransaction || (callback => callback())),
        endSession: jest.fn().mockResolvedValue(undefined)
    };
}

function mockTransactionalRepoLookup(repo) {
    const query = { session: jest.fn().mockResolvedValue(repo) };
    jest.spyOn(Repo, "findById").mockReturnValue(query);
    return query;
}

beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.restoreAllMocks());

describe("RepoLens API", () => {
    test("keeps the health endpoint available", async () => {
        const response = await request(app).get("/api/health");
        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({ success: true, message: "RepoLens API is running!" });
    });

    test("imports a public repository and avoids duplicate imports", async () => {
        const stored = { _id: "repo-id", fullName: "octo/demo" };
        const data = { name: "demo", fullName: "octo/demo", githubUrl: "https://github.com/octo/demo" };
        jest.spyOn(Repo, "findOne").mockResolvedValueOnce(null).mockResolvedValueOnce(stored);
        jest.spyOn(Repo, "create").mockResolvedValue(stored);
        github.importPublicRepository.mockResolvedValue(data);

        const first = await request(app).post("/api/repos/import").send({ githubUrl: "https://github.com/octo/demo" });
        const duplicate = await request(app).post("/api/repos/import").send({ githubUrl: "https://github.com/octo/demo.git" });
        expect(first.status).toBe(201);
        expect(first.body.data.fullName).toBe("octo/demo");
        expect(duplicate.status).toBe(200);
        expect(github.importPublicRepository).toHaveBeenCalledTimes(1);
    });

    test("rejects non-GitHub or malformed repository URLs", async () => {
        const response = await request(app).post("/api/repos/import").send({ githubUrl: "https://example.com/octo/demo" });
        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
        expect(github.importPublicRepository).not.toHaveBeenCalled();
    });

    test("creates and deletes a validated note", async () => {
        const repo = { _id: "507f1f77bcf86cd799439011" };
        jest.spyOn(Repo, "findById").mockResolvedValue(repo);
        jest.spyOn(Note, "create").mockResolvedValue({ _id: "note-id", repo: repo._id, type: "Finding", title: "Entry point", content: "Starts in server.js" });
        jest.spyOn(Note, "findByIdAndDelete").mockResolvedValue({ _id: "note-id" });

        const created = await request(app).post(`/api/repos/${repo._id}/notes`).send({ type: "Finding", title: "Entry point", content: "Starts in server.js" });
        const removed = await request(app).delete("/api/notes/507f1f77bcf86cd799439012");
        expect(created.status).toBe(201);
        expect(removed.status).toBe(200);
    });

    test("deletes only the selected repository and its associated notes", async () => {
        const target = { _id: "507f1f77bcf86cd799439011" };
        const other = { _id: "507f1f77bcf86cd799439012" };
        const repos = [target, other];
        const notes = [
            { _id: "note-a", repo: target._id },
            { _id: "note-b", repo: target._id },
            { _id: "note-c", repo: other._id }
        ];
        const session = createSession();
        jest.spyOn(mongoose, "startSession").mockResolvedValue(session);
        mockTransactionalRepoLookup(target);
        jest.spyOn(Note, "deleteMany").mockImplementation(async filter => {
            for (let i = notes.length - 1; i >= 0; i -= 1) if (notes[i].repo === filter.repo) notes.splice(i, 1);
            return { deletedCount: 2 };
        });
        jest.spyOn(Repo, "deleteOne").mockImplementation(async filter => {
            const index = repos.findIndex(repo => repo._id === filter._id);
            if (index < 0) return { deletedCount: 0 };
            repos.splice(index, 1);
            return { deletedCount: 1 };
        });

        const response = await request(app).delete(`/api/repos/${target._id}`);
        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({ success: true, message: "Repository and associated notes deleted.", data: { id: target._id } });
        expect(notes).toEqual([{ _id: "note-c", repo: other._id }]);
        expect(repos).toEqual([other]);
        expect(Note.deleteMany).toHaveBeenCalledWith({ repo: target._id }, { session });
        expect(Repo.deleteOne).toHaveBeenCalledWith({ _id: target._id }, { session });
        expect(session.endSession).toHaveBeenCalledTimes(1);
    });

    test("rejects an invalid repository id using the existing error response", async () => {
        jest.spyOn(mongoose, "startSession");
        const response = await request(app).delete("/api/repos/not-an-object-id");
        expect(response.status).toBe(400);
        expect(response.body).toEqual({ success: false, error: { message: "Repository id is invalid." } });
        expect(mongoose.startSession).not.toHaveBeenCalled();
    });

    test("returns 404 without deleting notes when the repository does not exist", async () => {
        const session = createSession();
        jest.spyOn(mongoose, "startSession").mockResolvedValue(session);
        mockTransactionalRepoLookup(null);
        jest.spyOn(Note, "deleteMany").mockResolvedValue({ deletedCount: 0 });
        jest.spyOn(Repo, "deleteOne").mockResolvedValue({ deletedCount: 0 });

        const response = await request(app).delete("/api/repos/507f1f77bcf86cd799439011");
        expect(response.status).toBe(404);
        expect(response.body).toEqual({ success: false, error: { message: "Repository not found." } });
        expect(Note.deleteMany).not.toHaveBeenCalled();
        expect(Repo.deleteOne).not.toHaveBeenCalled();
    });

    test("rolls back transactional deletion when repository removal fails", async () => {
        const target = { _id: "507f1f77bcf86cd799439011" };
        const repos = [target];
        const notes = [{ _id: "note-a", repo: target._id }];
        let rolledBack = false;
        const session = createSession(async callback => {
            const oldRepos = [...repos];
            const oldNotes = [...notes];
            try { return await callback(); }
            catch (error) {
                repos.splice(0, repos.length, ...oldRepos);
                notes.splice(0, notes.length, ...oldNotes);
                rolledBack = true;
                throw error;
            }
        });
        jest.spyOn(mongoose, "startSession").mockResolvedValue(session);
        mockTransactionalRepoLookup(target);
        jest.spyOn(Note, "deleteMany").mockImplementation(async filter => {
            for (let i = notes.length - 1; i >= 0; i -= 1) if (notes[i].repo === filter.repo) notes.splice(i, 1);
            return { deletedCount: 1 };
        });
        jest.spyOn(Repo, "deleteOne").mockRejectedValue(new Error("database detail must not reach the client"));
        jest.spyOn(console, "error").mockImplementation(() => {});

        const response = await request(app).delete(`/api/repos/${target._id}`);
        expect(response.status).toBe(500);
        expect(response.body.error.message).toBe("An unexpected server error occurred.");
        expect(rolledBack).toBe(true);
        expect(repos).toEqual([target]);
        expect(notes).toEqual([{ _id: "note-a", repo: target._id }]);
    });

    test("uses the ordered fallback only for a recognized unsupported-transaction error", async () => {
        const target = { _id: "507f1f77bcf86cd799439011" };
        const unsupported = Object.assign(new Error("Transaction numbers are only allowed on a replica set member or mongos"), { code: 20 });
        const session = createSession(async () => { throw unsupported; });
        jest.spyOn(mongoose, "startSession").mockResolvedValue(session);
        jest.spyOn(Repo, "findById").mockResolvedValue(target);
        jest.spyOn(Note, "deleteMany").mockResolvedValue({ deletedCount: 1 });
        jest.spyOn(Repo, "deleteOne").mockResolvedValue({ deletedCount: 1 });

        const response = await request(app).delete(`/api/repos/${target._id}`);
        expect(response.status).toBe(200);
        expect(Note.deleteMany).toHaveBeenCalledWith({ repo: target._id });
        expect(Repo.deleteOne).toHaveBeenCalledWith({ _id: target._id });
        expect(session.endSession).toHaveBeenCalledTimes(1);
    });

    test("does not use fallback for an unrelated transaction failure", async () => {
        const failure = Object.assign(new Error("temporary database failure"), { code: 91 });
        const session = createSession(async () => { throw failure; });
        jest.spyOn(mongoose, "startSession").mockResolvedValue(session);
        jest.spyOn(Repo, "findById").mockResolvedValue({ _id: "507f1f77bcf86cd799439011" });
        jest.spyOn(Note, "deleteMany").mockResolvedValue({ deletedCount: 1 });
        jest.spyOn(Repo, "deleteOne").mockResolvedValue({ deletedCount: 1 });
        jest.spyOn(console, "error").mockImplementation(() => {});

        const response = await request(app).delete("/api/repos/507f1f77bcf86cd799439011");
        expect(response.status).toBe(500);
        expect(Note.deleteMany).not.toHaveBeenCalled();
        expect(Repo.deleteOne).not.toHaveBeenCalled();
    });

    test("does not delete a repository when fallback note cleanup fails", async () => {
        const target = { _id: "507f1f77bcf86cd799439011" };
        const unsupported = Object.assign(new Error("Transaction numbers are only allowed on a replica set member or mongos"), { code: 20 });
        const session = createSession(async () => { throw unsupported; });
        jest.spyOn(mongoose, "startSession").mockResolvedValue(session);
        jest.spyOn(Repo, "findById").mockResolvedValue(target);
        jest.spyOn(Note, "deleteMany").mockRejectedValue(new Error("private database detail"));
        jest.spyOn(Repo, "deleteOne").mockResolvedValue({ deletedCount: 1 });
        jest.spyOn(console, "error").mockImplementation(() => {});

        const response = await request(app).delete(`/api/repos/${target._id}`);
        expect(response.status).toBe(500);
        expect(response.body.error.message).toBe("An unexpected server error occurred.");
        expect(Repo.deleteOne).not.toHaveBeenCalled();
    });

    test("returns a sanitized error if fallback repository deletion fails after note cleanup", async () => {
        const target = { _id: "507f1f77bcf86cd799439011" };
        const repos = [target];
        const notes = [{ _id: "note-a", repo: target._id }];
        const unsupported = Object.assign(new Error("Transaction numbers are only allowed on a replica set member or mongos"), { code: 20 });
        const session = createSession(async () => { throw unsupported; });
        jest.spyOn(mongoose, "startSession").mockResolvedValue(session);
        jest.spyOn(Repo, "findById").mockResolvedValue(target);
        jest.spyOn(Note, "deleteMany").mockImplementation(async filter => {
            for (let i = notes.length - 1; i >= 0; i -= 1) if (notes[i].repo === filter.repo) notes.splice(i, 1);
            return { deletedCount: 1 };
        });
        jest.spyOn(Repo, "deleteOne").mockRejectedValue(new Error("private database detail"));
        jest.spyOn(console, "error").mockImplementation(() => {});

        const response = await request(app).delete(`/api/repos/${target._id}`);
        expect(response.status).toBe(500);
        expect(response.body.error.message).toBe("An unexpected server error occurred.");
        expect(Note.deleteMany.mock.invocationCallOrder[0]).toBeLessThan(Repo.deleteOne.mock.invocationCallOrder[0]);
        expect(repos).toEqual([target]);
        expect(notes).toEqual([]);
    });

    test("preserves the existing repository list response", async () => {
        const repo = { _id: "507f1f77bcf86cd799439011", fullName: "octo/demo" };
        const query = {
            sort: jest.fn().mockReturnThis(),
            skip: jest.fn().mockReturnThis(),
            limit: jest.fn().mockResolvedValue([repo])
        };
        jest.spyOn(Repo, "find").mockReturnValue(query);
        jest.spyOn(Repo, "countDocuments").mockResolvedValue(1);

        const response = await request(app).get("/api/repos");
        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({ success: true, data: [repo], pagination: { page: 1, limit: 20, total: 1, pages: 1 } });
    });
});
