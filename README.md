# RepoLens

**Understand any codebase. Keep every discovery.**

RepoLens is a full-stack MERN developer productivity and codebase intelligence application. It enables developers to import public GitHub repositories, inspect repository metadata and structure, analyze programming language distributions, dependencies, static imports, and comment markers (`TODO`/`FIXME`), and maintain a persistent Knowledge Log of findings, architectural decisions, and bug investigations.

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [Core Features](#core-features)
3. [Technology Stack](#technology-stack)
4. [System Architecture](#system-architecture)
5. [Project Directory Structure](#project-directory-structure)
6. [API Documentation](#api-documentation)
7. [Database Design](#database-design)
8. [Analysis Limitations](#analysis-limitations)
9. [Installation and Setup](#installation-and-setup)
10. [Testing and Quality Assurance](#testing-and-quality-assurance)
11. [AI-Assisted Development Experience](#ai-assisted-development-experience)
12. [Security Considerations](#security-considerations)
13. [Future Improvements](#future-improvements)
14. [Screenshots and Demo](#screenshots-and-demo)
15. [Author](#author)

---

## Problem Statement

Developers frequently onboard onto or investigate unfamiliar repositories. Understanding a new codebase typically requires manually piecing together:

- Folder and file hierarchy
- Programming language composition
- Declared package dependencies
- Static module imports
- Existing `TODO` and `FIXME` comment markers
- Architectural decisions and previously investigated issues

Without a dedicated workspace, technical discoveries become scattered across local scratchpads, chat threads, and separate documents. RepoLens centralizes bounded repository analysis and persistent engineering notes in one structured workspace.

---

## Core Features

### A. GitHub Repository Import
- Imports public GitHub repositories via `https://github.com/{owner}/{repository}` URLs (with optional `.git` suffix).
- Validates URL structure, protocol (`https:`), host (`github.com`), and owner/repository naming rules on both the frontend and backend.
- Fetches repository metadata, language byte statistics, recursive Git trees, and raw manifest/source files through the GitHub REST API and `raw.githubusercontent.com`.
- Detects duplicate repository imports and returns the existing record with HTTP `200` rather than creating duplicates.
- Persists analyzed repository records in MongoDB.

### B. Bounded Static Repository Analysis
- Extracts repository metadata (`name`, `fullName`, `description`, `owner`, `defaultBranch`, `analyzedAt`).
- Indexes file and folder structure, programming language byte counts, `package.json` dependencies, static JS/TS imports, and `TODO`/`FIXME` comment markers.
- **Important distinction:** All code inspection is bounded and pattern-based (static regex/manifest parsing), not full semantic or AST-level understanding of the entire codebase.

### C. Repository Structure Explorer
- Displays indexed folders and files in an interactive hierarchical tree ([FileTree.jsx](client/src/components/FileTree.jsx)).
- Supports expanding and collapsing individual folders as well as **Expand all** / **Collapse all** controls.
- Visually distinguishes folders, source files, configuration files, and documentation files, while formatting file sizes (`B`, `KB`, `MB`).

### D. Language Distribution
- Visualizes language composition using a custom SVG donut chart and horizontal percentage bars ([LanguageChart.jsx](client/src/components/LanguageChart.jsx)).
- Percentages are calculated directly from GitHub's per-language byte counts returned by `/repos/{owner}/{repo}/languages` (`languageBytes / totalBytes * 100`).

### E. Dependency Analysis
- Parses `package.json` manifests (up to 25 files per repository) and extracts:
  - `dependencies` (`dependency`)
  - `devDependencies` (`devDependency`)
  - `peerDependencies` (`peerDependency`)
  - `optionalDependencies` (`optionalDependency`)
- Groups packages by dependency type with declared version ranges. Only `package.json` manifests are parsed; other package managers (e.g., `requirements.txt`, `Cargo.toml`, `pom.xml`) are not parsed.

### F. Import Analysis
- Extracts static import/export/require specifiers from `.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts`, and `.cts` files using regex patterns (`import ... from`, `export ... from`, `require(...)`).
- Groups unique extracted specifiers into **Package & Built-in Imports** and **Relative Module Imports** (specifiers starting with `.`).
- Pattern-based extraction does not resolve path aliases, dynamic `import()` expressions, or non-JS/TS languages.

### G. TODO / FIXME Analysis
- Scans single-line (`// ...`) and block (`/* ... */`) comments in inspected JavaScript and TypeScript files for `\bTODO\b` and `\bFIXME\b` markers.
- Reports separate counts for `todoCount` and `fixmeCount`. These markers represent developer comments only and do **not** automatically indicate confirmed software bugs.

### H. Knowledge Log
- Maintains persistent engineering notes attached to each repository across three categories:
  1. `Finding`
  2. `Decision`
  3. `Bug`
- Supports creating notes (with type, title up to 160 characters, and content up to 10,000 characters), viewing notes sorted newest-first, and deleting individual notes with confirmation.

### I. Markdown Export
- Exports a downloadable `<repository>-repolens.md` report directly from the browser ([markdownExport.js](client/src/utils/markdownExport.js)).
- Includes repository metadata, analysis overview (`TODO`/`FIXME` counts, file-tree entry count, truncation status), language byte table, dependency table, unique static imports, file tree listing, analysis limitations, and all recorded Knowledge Log notes.

### J. Repository Management
- Lists saved repositories in a paginated workspace (`page` and `limit` query parameters, defaulting to 20 per page).
- Provides direct navigation to each repository's analytics report (`/repos/:id`).
- Supports repository deletion with a confirmation dialog and automatic cleanup of all associated Knowledge Log notes (using MongoDB transactions when supported, with an ordered fallback).

---

## Technology Stack

Verified directly from [client/package.json](client/package.json) and [server/package.json](server/package.json):

### Frontend
- **React** (`^19.3.1`) & **React DOM** (`^19.3.1`)
- **Vite** (`^8.4.3`) with `@vitejs/plugin-react` (`^6.3.1`)
- **React Router DOM** (`^7.18.7`)
- **Axios** (`^1.22.0`)
- **Lucide React** (`^1.91.0`)
- **JavaScript (ES Modules)** & **CSS** (`index.css`, `App.css`)

### Backend
- **Node.js** & **Express.js** (`^5.3.0`)
- **Mongoose** (`^9.13.4`)
- **Axios** (`^1.22.0`)
- **CORS** (`^2.8.6`)
- **dotenv** (`^18.0.10`)
- **express-validator** (`^7.3.2`)

### Database & External Services
- **MongoDB Atlas** (via Mongoose)
- **GitHub REST API** (`https://api.github.com`) & **Raw GitHub Content** (`https://raw.githubusercontent.com`)

### Testing & Development Tools
- **Jest** (`^30.5.2`) & **Supertest** (`^7.3.2`) for backend automated testing
- **Nodemon** (`^3.1.14`) for backend development
- **oxlint** (`^1.97.0`) for frontend linting
- **Git**, **GitHub**, **VS Code**, **Codex**, **Antigravity**, **Code0**

---

## System Architecture

RepoLens separates presentation, API transport, routing/controllers, analysis services, and Mongoose persistence:

```mermaid
flowchart TD
    UI["React 19 + Vite Frontend\n(DashboardPage, RepositoryPage, Components)"]
    API["Axios API Service\n(client/src/services/api.js)"]
    Proxy["Vite Dev Proxy (/api -> localhost:5000)"]
    Express["Express 5 REST API\n(server/server.js)"]
    Routes["Express Routes\n(repoRoutes.js, noteRoutes.js)"]
    Controllers["Controllers\n(repoController.js, noteController.js)"]
    Services["Services\n(githubImportService.js, analyzerService.js)"]
    Models["Mongoose Models\n(Repo.js, Note.js)"]
    Mongo[("MongoDB Atlas")]
    GitHub["GitHub REST API &\nraw.githubusercontent.com"]

    UI --> API
    API --> Proxy
    Proxy --> Express
    Express --> Routes
    Routes --> Controllers
    Controllers --> Services
    Controllers --> Models
    Services --> GitHub
    Models --> Mongo
```

### Layer Responsibilities
- **Frontend (`client/src/`)**: Renders the workspace dashboard, repository analytics report, interactive file tree, SVG language donut chart, Knowledge Log form/list, and client-side Markdown export.
- **Routes (`server/routes/`)**: Maps `/api/repos` and `/api/notes` endpoints to controller handlers.
- **Controllers (`server/controllers/`)**: Validates inputs (`ObjectId` checks, note field bounds), orchestrates duplicate checks, manages pagination, and handles cascading note cleanup on repository deletion.
- **Services (`server/services/`)**: `githubImportService.js` handles GitHub URL parsing, API/raw fetching, rate-limit/auth/error mapping, and concurrency-limited file downloads; `analyzerService.js` builds the file tree, extracts `package.json` dependencies, and runs bounded regex scans for imports and `TODO`/`FIXME` markers.
- **Models (`server/models/`)**: Defines `Repo` and `Note` Mongoose schemas with validation and timestamps.

---

## Project Directory Structure

```text
RepoLens/
├── .gitignore
├── README.md
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── public/
│   │   └── repolens-logo.svg
│   └── src/
│       ├── App.css
│       ├── App.jsx
│       ├── index.css
│       ├── main.jsx
│       ├── components/
│       │   ├── AppShell.jsx
│       │   ├── ConfirmDialog.jsx
│       │   ├── FeedbackMessage.jsx
│       │   ├── FileTree.jsx
│       │   ├── LanguageChart.jsx
│       │   ├── NoteForm.jsx
│       │   └── RepoCard.jsx
│       ├── pages/
│       │   ├── DashboardPage.jsx
│       │   └── RepositoryPage.jsx
│       ├── services/
│       │   └── api.js
│       └── utils/
│           └── markdownExport.js
└── server/
    ├── package.json
    ├── server.js
    ├── config/
    │   └── db.js
    ├── controllers/
    │   ├── noteController.js
    │   └── repoController.js
    ├── middleware/
    │   └── errorHandler.js
    ├── models/
    │   ├── Note.js
    │   └── Repo.js
    ├── routes/
    │   ├── noteRoutes.js
    │   └── repoRoutes.js
    ├── services/
    │   ├── analyzerService.js
    │   └── githubImportService.js
    └── tests/
        ├── analyzerService.test.js
        └── api.test.js
```

---

## API Documentation

All endpoints are mounted under `/api` in [server/server.js](server/server.js).

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Check API status |
| `POST` | `/api/repos/import` | Import and analyze a public GitHub repository |
| `GET` | `/api/repos` | List saved repositories (paginated) |
| `GET` | `/api/repos/:id` | Retrieve full repository analysis |
| `DELETE` | `/api/repos/:id` | Delete a saved repository and its associated notes |
| `POST` | `/api/repos/:id/notes` | Create a Knowledge Log note for a repository |
| `GET` | `/api/repos/:id/notes` | Retrieve Knowledge Log notes for a repository |
| `DELETE` | `/api/notes/:id` | Delete a Knowledge Log note |

*(Note: In [noteRoutes.js](server/routes/noteRoutes.js), the route parameter is defined as `/:id` mounted at `/api/notes`, corresponding to the note's MongoDB ID.)*

### 1. `GET /api/health`
- **Purpose:** Verify that the Express API is running.
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "RepoLens API is running!",
  "timestamp": "2026-12-15T05:51:29.970Z"
}
```
*(The `timestamp` value is dynamically generated.)*

### 2. `POST /api/repos/import`
- **Purpose:** Validate a public GitHub URL, fetch repository data/files, run bounded static analysis, and store the record.
- **Request Body:**
```json
{
  "githubUrl": "https://github.com/owner/repository"
}
```
- **Success Responses:**
  - `201 Created`: `{ "success": true, "message": "Repository imported and analyzed.", "data": { ...repo } }`
  - `200 OK` (if already imported): `{ "success": true, "message": "Repository was already imported.", "data": { ...repo } }`
- **Error Responses:**
  - `400 Bad Request`: Invalid or non-public GitHub URL.
  - `403 Forbidden`: Private repository or GitHub API access denied.
  - `404 Not Found`: Repository not found on GitHub.
  - `422 Unprocessable Entity`: Missing default branch.
  - `429 Too Many Requests`: GitHub API rate limit reached.
  - `502 Bad Gateway`: GitHub unavailable (`GITHUB_UNAVAILABLE`) or token error (`GITHUB_AUTH_ERROR`).

### 3. `GET /api/repos`
- **Purpose:** Retrieve saved repositories sorted by `createdAt` descending.
- **Query Parameters:** `page` (default `1`, min `1`), `limit` (default `20`, min `1`, max `100`).
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": [ /* repository documents */ ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "pages": 1
  }
}
```

### 4. `GET /api/repos/:id`
- **Purpose:** Retrieve a single analyzed repository by MongoDB ObjectId.
- **Success Response (`200 OK`):** `{ "success": true, "data": { ...repo } }`
- **Error Responses:** `400 Bad Request` (`"Repository id is invalid."`), `404 Not Found` (`"Repository not found."`).

### 5. `DELETE /api/repos/:id`
- **Purpose:** Delete a repository and all associated Knowledge Log notes.
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Repository and associated notes deleted.",
  "data": { "id": "..." }
}
```
- **Error Responses:** `400 Bad Request` (`"Repository id is invalid."`), `404 Not Found` (`"Repository not found."`).

### 6. `POST /api/repos/:id/notes`
- **Purpose:** Create a Knowledge Log note attached to a repository.
- **Request Body:**
```json
{
  "type": "Finding",
  "title": "Short summary (1-160 characters)",
  "content": "Detailed observation (1-10000 characters)"
}
```
- **Success Response (`201 Created`):** `{ "success": true, "message": "Note created.", "data": { ...note } }`
- **Error Responses:** `400 Bad Request` (invalid repository ID or invalid `type`/`title`/`content`), `404 Not Found` (`"Repository not found."`).

### 7. `GET /api/repos/:id/notes`
- **Purpose:** Retrieve all Knowledge Log notes for a repository sorted by `createdAt` descending.
- **Success Response (`200 OK`):** `{ "success": true, "data": [ /* note documents */ ] }`
- **Error Responses:** `400 Bad Request` (`"Repository id is invalid."`), `404 Not Found` (`"Repository not found."`).

### 8. `DELETE /api/notes/:id`
- **Purpose:** Permanently delete a single Knowledge Log note.
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Note deleted.",
  "data": { "id": "..." }
}
```
- **Error Responses:** `400 Bad Request` (`"Note id is invalid."`), `404 Not Found` (`"Note not found."`).

---

## Database Design

Defined in [server/models/Repo.js](server/models/Repo.js) and [server/models/Note.js](server/models/Note.js).

```mermaid
erDiagram
    REPO ||--o{ NOTE : "has many"
    REPO {
        ObjectId _id
        String name
        String fullName "unique"
        String description
        String githubUrl "unique, indexed"
        String owner
        String defaultBranch
        Mixed languages
        Array fileTree
        Array dependencies
        Array imports
        Mixed analysisLimits
        Number todoCount
        Number fixmeCount
        Date analyzedAt
        Date createdAt
        Date updatedAt
    }
    NOTE {
        ObjectId _id
        ObjectId repo "ref Repo, indexed"
        String type "Finding | Decision | Bug"
        String title "max 160 chars"
        String content "max 10000 chars"
        Date createdAt
        Date updatedAt
    }
```

### Schema & Cleanup Behavior
- **Timestamps:** Both `Repo` and `Note` enable `{ timestamps: true }` (`createdAt`, `updatedAt`).
- **Validation:** `Note.type` is restricted to `["Finding", "Decision", "Bug"]`; `title` is trimmed with `maxlength: 160`; `content` is trimmed with `maxlength: 10000`. `Repo.todoCount` and `Repo.fixmeCount` enforce `min: 0`.
- **Cascading Cleanup:** Deleting a repository via `DELETE /api/repos/:id` removes all `Note` documents where `repo === repo._id` inside a MongoDB transaction (falling back to ordered deletion `Note.deleteMany` followed by `Repo.deleteOne` on standalone MongoDB instances that do not support transactions).

---

## Analysis Limitations

Verified from [server/services/analyzerService.js](server/services/analyzerService.js) and [server/services/githubImportService.js](server/services/githubImportService.js):

- **Maximum tree entries:** At most `5,000` repository tree entries (`MAX_TREE_FILES = 5000`) are retained; larger trees set `analysisLimits.treeWasTruncated = true`.
- **Maximum source files:** At most `100` JavaScript/TypeScript source files (`SOURCE_FILE_LIMIT = 100`) are fetched and scanned.
- **Maximum manifest files:** At most `25` `package.json` files (`PACKAGE_FILE_LIMIT = 25`) are fetched and parsed.
- **Maximum file size:** Individual fetched files are capped at `256 KB` (`256 * 1024` bytes).
- **Static import parsing:** Uses regex patterns for `import ... from`, `export ... from`, and `require(...)` in JS/TS files only; it does not resolve path aliases, dynamic imports, or imports in other languages.
- **TODO/FIXME markers:** Extracted via regex over `//` and `/* ... */` comments; counts may miss unusual syntax and do not represent confirmed bugs.
- **Public scope only:** Only public GitHub repositories over `https://github.com/{owner}/{repository}` are supported.

---

## Installation and Setup

### Prerequisites
- **Node.js** (LTS recommended) and **npm**
- **MongoDB Atlas** account (or reachable MongoDB cluster)
- **Git** and a **GitHub** account

### 1. Clone and Open the Repository (Windows PowerShell)

```powershell
git clone <your-repository-url>
cd RepoLens
```

### 2. Install Dependencies

Backend:
```powershell
cd server
npm install
cd ..
```

Frontend:
```powershell
cd client
npm install
cd ..
```

### 3. Configure Environment Variables

Create `server/.env` (never commit this file; `.gitignore` excludes `**/.env`):

```env
MONGO_URI=your_mongodb_connection_string
PORT=5000
GITHUB_TOKEN=your_github_token_if_required
```

- Keep all database credentials and tokens private.
- Ensure your current IP address is allowed in **MongoDB Atlas Network Access**.
- `GITHUB_TOKEN` is optional and used by `githubImportService.js` as a Bearer token when present to increase GitHub API rate limits.

### 4. Run the Application

**Terminal 1 — Backend (`server/`):**
```powershell
cd server
npm start
```
*(For auto-reload during development, `npm run dev` runs `nodemon server.js`.)*

**Terminal 2 — Frontend (`client/`):**
```powershell
cd client
npm run dev
```
Vite serves the frontend (default `http://localhost:5173`) and proxies `/api` requests to `http://localhost:5000`.

---

## Testing and Quality Assurance

The following reflects verified test runs and explicitly separates passing checks from externally blocked or unverified items.

### Passed Tests
- **Backend Automated Testing (`server/`):**
  - `2` test suites passed (`analyzerService.test.js`, `api.test.js`).
  - `17` tests passed.
- **Frontend Build & Proxy:**
  - Frontend served successfully via Vite dev server.
  - Vite proxy routing and backend-offline proxy behavior verified.
  - Production build (`vite build`) completed successfully, transforming `2,292` modules.
- **Database:**
  - MongoDB Atlas connected successfully during API verification.
- **Live API Endpoints Verified:**
  - `GET /api/health` → `200 OK` (`success: true`, `"RepoLens API is running!"`).
  - `GET /api/repos` and pagination.
  - Duplicate import handling, invalid GitHub URL validation, repository detail retrieval, missing repository handling (`404`), invalid repository ID validation (`400`), and repository `DELETE` missing-resource handling (`404`).
  - Note validation, `Finding` / `Decision` / `Bug` note creation, note persistence, note deletion, and cleanup verification.

### Failed or Externally Blocked Tests
- **Public GitHub Repository Import (`octocat/Spoon-Knife`):** Returned `GITHUB_UNAVAILABLE` due to a temporary GitHub availability/network failure rather than a confirmed application defect.

### Blocked / Unverified Browser Tests
Live interactive browser testing could not be executed in the automated browser environment (Chrome remote debugging / `DevToolsActivePort` unavailable), so the following remain unverified in a live browser session:
- Responsive layout at `1440 × 900`, `1366 × 768`, and `390 × 844`
- Browser console error inspection
- Interactive file-tree expand/collapse behavior in the UI
- Markdown report download through the UI
- Successful repository deletion and cascading note cleanup through the UI
- Dashboard form interactions and visual loading, error, and success states

---

## AI-Assisted Development Experience

- **Codex:** Assisted with backend implementation and debugging.
- **Antigravity:** Assisted with frontend UI redesign and project documentation.
- **Code0:** Used for frontend testing and QA activities (to be documented separately in `CODE0_LOG.md`).

All AI-assisted outputs were reviewed against the actual codebase and build/test outputs.

---

## Security Considerations

- **Secrets Management:** Database connection strings and optional `GITHUB_TOKEN` values are loaded via `dotenv` from `server/.env` and excluded from Git via `.gitignore`.
- **Input Validation:** GitHub URLs are strictly validated for `https:`, `github.com`, and safe owner/repo characters; repository paths are checked against traversal (`..`, backslashes, null bytes); MongoDB ObjectIds and note field lengths are validated before querying.
- **Safe Error Handling:** [errorHandler.js](server/middleware/errorHandler.js) suppresses stack traces, database internals, and environment values from API error responses.
- **Public Repository Scope:** Private repositories are explicitly rejected (`403 PRIVATE_REPOSITORY`).
- **Authentication:** The current version of RepoLens does **not** implement user authentication or multi-user authorization; it operates as a single-workspace application.

---

## Future Improvements

- Private repository support with user-scoped OAuth/token handling
- User authentication and isolated per-user workspaces
- Additional language and manifest parsers (Python, Go, Rust, Java, etc.)
- AST-based semantic code analysis and cross-file dependency graphs
- Automated end-to-end browser testing (Playwright/Cypress) across desktop and mobile viewports
- Improved GitHub import retry/backoff handling for transient network failures

---

## Screenshots and Demo

No verified UI screenshots or live deployment URLs are currently included in the repository.

**Recommended screenshots to capture and add to `docs/screenshots/` (or similar) before final submission:**
1. **Dashboard** — Full workspace overview with hero and saved repository cards
2. **Repository Analyzer** — GitHub URL import form and validation/feedback states
3. **Repository Analysis Report** — Report header and 4 analytics metric cards
4. **Language Distribution** — SVG donut chart and percentage breakdown bars
5. **Knowledge Log** — Note creation form and saved Finding/Decision/Bug entries
6. **Markdown Export** — Exported `.md` report preview

---

## Author

- **Author:** Bamathi G
- **Project:** RepoLens
- **Institution:** KPR Institute of Engineering and Technology
- **Repository:** `<your-public-github-repository-url>` *(placeholder — add your public repository link)*
