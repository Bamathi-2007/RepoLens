# RepoLens Copilot Instructions

## Repository layout

- `client/` is a standalone React 19 + Vite application using JavaScript and ES modules.
- `server/` is a standalone Express 5 + Mongoose API using CommonJS modules.
- The two packages have separate `package.json` files and lockfiles; install and run commands must be executed in the package directory.
- The client currently contains a Vite starter UI and does not yet call the API or define a proxy. The server is exposed independently on `PORT` (default `5000`).

## Setup and commands

Install dependencies separately:

```powershell
cd client
npm install
cd ..\server
npm install
```

Server:

```powershell
cd server
npm run dev       # nodemon server.js
npm start         # node server.js
npm test          # Jest, runInBand
npm test -- --runTestsByPath tests/analyzerService.test.js
npm test -- --runTestsByPath tests/api.test.js
npm test -- --runTestsByPath tests/analyzerService.test.js -t "builds a folder"
```

Client:

```powershell
cd client
npm run dev
npm run build
npm run lint
npm run preview
```

There is no client test script in the current package.

Server environment variables read by the code:

- `MONGO_URI`: MongoDB Atlas connection string.
- `GITHUB_TOKEN`: optional GitHub API bearer token.
- `PORT`: HTTP port; defaults to `5000`.

`server/.env` is ignored by Git. Do not commit credentials or expose environment values in API responses.

## Architecture

`server/server.js` creates the Express app, applies JSON/CORS middleware, mounts `/api/repos` and `/api/notes`, and connects to MongoDB only when run as the entry point. Exported `app` is also used by Supertest.

The API is organized by route -> controller -> model/service:

- `routes/` maps HTTP paths to handlers.
- `controllers/` owns request validation and HTTP response handling.
- `models/` defines Mongoose schemas for repositories and notes.
- `services/githubImportService.js` validates public GitHub URLs, calls GitHub's REST API and raw-file host, and assembles import data.
- `services/analyzerService.js` is the bounded static analyzer: it builds the file tree, extracts package dependencies and static imports, and counts comment TODO/FIXME markers.
- `middleware/errorHandler.js` provides the shared JSON error format and prevents database/internal details from reaching clients.

Repository imports are deduplicated by `githubUrl` and `fullName`. Import analysis is deliberately bounded: at most 100 JS/TS source files and 25 `package.json` files, 256 KB per file, and 5000 tree entries. Preserve `analysisLimits` and the existing limitations when changing analysis behavior.

## API and data conventions

- Success responses use `{ success: true, ... }`; errors use `{ success: false, error: { message, code? } }`.
- Controllers pass operational failures to `next(error)` and rely on `middleware/errorHandler.js`.
- Validate Mongoose ObjectIds for `:id` routes before querying.
- Repository notes are one of `Finding`, `Decision`, or `Bug`, with a title limit of 160 characters and content limit of 10000 characters.
- Repository and note timestamps are created by Mongoose `timestamps: true`.

## Implementation conventions

- Keep server code CommonJS (`require`/`module.exports`) and client code ESM (`import`/`export`).
- Keep GitHub URL validation, GitHub API mapping, and static analysis in the service modules rather than routes or React components.
- When fetching repository content, continue rejecting unsafe paths and limiting concurrency/content sizes. Static import extraction and TODO/FIXME counting are pattern-based, not semantic code analysis.
- Jest tests mock Mongoose methods and GitHub imports; no real database or network is required for the current suite.
- A test added beside `server/tests/` can be run by file path with `npm test -- --runTestsByPath tests/<file>.test.js`.
