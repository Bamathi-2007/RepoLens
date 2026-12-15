const mongoose = require("mongoose");
const Repo = require("../models/Repo");
const Note = require("../models/Note");
const { importPublicRepository, parsePublicRepositoryUrl } = require("../services/githubImportService");

async function importRepo(req, res, next) {
    try {
        const { githubUrl } = req.body || {};
        const target = parsePublicRepositoryUrl(githubUrl);
        const existing = await Repo.findOne({ githubUrl: target.githubUrl });
        if (existing) return res.status(200).json({ success: true, message: "Repository was already imported.", data: existing });
        const details = await importPublicRepository(target.githubUrl);
        const repo = await Repo.create(details);
        return res.status(201).json({ success: true, message: "Repository imported and analyzed.", data: repo });
    } catch (error) {
        if (error.code === 11000) {
            try {
                const target = parsePublicRepositoryUrl(req.body?.githubUrl);
                const existing = await Repo.findOne({ githubUrl: target.githubUrl });
                if (existing) return res.status(200).json({ success: true, message: "Repository was already imported.", data: existing });
            } catch { /* Continue through normal error handling. */ }
        }
        return next(error);
    }
}

async function listRepos(req, res, next) {
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
        const [items, total] = await Promise.all([
            Repo.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
            Repo.countDocuments()
        ]);
        return res.status(200).json({ success: true, data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
    } catch (error) { return next(error); }
}

async function getRepo(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: { message: "Repository id is invalid." } });
        const repo = await Repo.findById(req.params.id);
        if (!repo) return res.status(404).json({ success: false, error: { message: "Repository not found." } });
        return res.status(200).json({ success: true, data: repo });
    } catch (error) { return next(error); }
}

function isUnsupportedTransactionError(error) {
    const message = error?.message || "";
    const codeName = error?.codeName || "";
    const standaloneTransactionMessage = error?.code === 20 &&
        /transaction numbers are only allowed on a replica set member or mongos/i.test(message);
    const unsupportedTransactionOperation = (error?.code === 263 || codeName === "OperationNotSupportedInTransaction") &&
        /transaction/i.test(`${codeName} ${message}`);
    return standaloneTransactionMessage || unsupportedTransactionOperation;
}

async function findRepoForDeletion(id, session) {
    const query = Repo.findById(id);
    return session ? query.session(session) : query;
}

async function deleteRepoFallback(id) {
    const repo = await findRepoForDeletion(id);
    if (!repo) return { notFound: true };

    // Without transactions this is deliberately ordered: if note cleanup fails,
    // the repository is left untouched. A later repository-delete failure can
    // leave the repository without notes, so this path is not atomic. A note
    // created concurrently after cleanup can also survive with a deleted repo
    // reference because this fallback does not lock note creation.
    await Note.deleteMany({ repo: repo._id });
    const result = await Repo.deleteOne({ _id: repo._id });
    if (result.deletedCount !== 1) throw new Error("Repository deletion did not complete.");
    return { id: repo._id };
}

async function deleteRepo(req, res, next) {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, error: { message: "Repository id is invalid." } });
    }

    let session;
    let result;
    try {
        session = await mongoose.startSession();
        try {
            await session.withTransaction(async () => {
                result = null;
                const repo = await findRepoForDeletion(req.params.id, session);
                if (!repo) {
                    result = { notFound: true };
                    return;
                }
                await Note.deleteMany({ repo: repo._id }, { session });
                const deletion = await Repo.deleteOne({ _id: repo._id }, { session });
                if (deletion.deletedCount !== 1) throw new Error("Repository deletion did not complete.");
                result = { id: repo._id, notFound: false };
            });
        } catch (error) {
            if (!isUnsupportedTransactionError(error)) throw error;
            await session.endSession();
            session = null;
            result = await deleteRepoFallback(req.params.id);
        }
        if (session) {
            await session.endSession();
            session = null;
        }
        if (result.notFound) return res.status(404).json({ success: false, error: { message: "Repository not found." } });
        return res.status(200).json({
            success: true,
            message: "Repository and associated notes deleted.",
            data: { id: result.id }
        });
    } catch (error) {
        if (session) {
            try { await session.endSession(); } catch { /* Preserve the original database error. */ }
        }
        return next(error);
    }
}

async function addNote(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: { message: "Repository id is invalid." } });
        const { type, title, content } = req.body || {};
        if (!(["Finding", "Decision", "Bug"].includes(type)) || typeof title !== "string" || !title.trim() || title.trim().length > 160 ||
            typeof content !== "string" || !content.trim() || content.trim().length > 10000) {
            return res.status(400).json({ success: false, error: { message: "Provide a valid note type, title (1–160 characters), and content (1–10000 characters)." } });
        }
        const repo = await Repo.findById(req.params.id);
        if (!repo) return res.status(404).json({ success: false, error: { message: "Repository not found." } });
        const note = await Note.create({ repo: repo._id, type, title: title.trim(), content: content.trim() });
        return res.status(201).json({ success: true, message: "Note created.", data: note });
    } catch (error) { return next(error); }
}

async function listNotes(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: { message: "Repository id is invalid." } });
        const repo = await Repo.findById(req.params.id);
        if (!repo) return res.status(404).json({ success: false, error: { message: "Repository not found." } });
        const notes = await Note.find({ repo: repo._id }).sort({ createdAt: -1 });
        return res.status(200).json({ success: true, data: notes });
    } catch (error) { return next(error); }
}

module.exports = { addNote, deleteRepo, getRepo, importRepo, listNotes, listRepos };
