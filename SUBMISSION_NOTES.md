# RepoLens Submission Notes

## Project

**RepoLens** is a local repository intelligence workspace that imports public GitHub projects, presents bounded static analysis, and keeps engineering notes with each repository.

## Problem being solved

When investigating an unfamiliar codebase, developers must manually piece together its structure, languages, dependencies, imports, and known engineering concerns. RepoLens puts these observations and a persistent Finding/Decision/Bug knowledge log in one place.

## Main features

- Import and deduplicate public GitHub repositories.
- Paginated repository dashboard and repository-detail report.
- Repository metadata, file/folder tree, language byte statistics, package dependencies, static imports, and TODO/FIXME comment counts.
- Expandable repository tree and language visualizations.
- Persistent Finding, Decision, and Bug notes, with create/list/delete.
- Markdown report download with repository analysis and notes.
- Repository deletion in RepoLens, including associated-note cleanup.

Analysis is bounded and pattern-based, not semantic code understanding.

## Technology stack

- **Frontend:** React 19, React Router, Axios, Vite, JavaScript/ES modules, CSS, Lucide React.
- **Backend:** Node.js, Express 5, Axios, Mongoose, CommonJS.
- **Database:** MongoDB Atlas through Mongoose.
- **External data:** GitHub REST API and `raw.githubusercontent.com`.
- **Backend tests:** Jest and Supertest.

Versions are declared in `client/package.json` and `server/package.json`.

## High-level architecture

The React dashboard and detail views call the shared Axios service in `client/src/services/api.js`. In development, Vite proxies `/api` to the Express server on port 5000. Express mounts repository and note routes; controllers validate input and orchestrate work through the import/analyzer services and Mongoose models. Repository and note documents are stored in MongoDB. GitHub API calls are made server-side; the client does not call GitHub directly.

## Run locally

Prerequisites: Node.js/npm and a reachable MongoDB Atlas cluster (or compatible MongoDB deployment).

Install dependencies separately:

```powershell
cd server
npm install
cd ..\client
npm install
```

Configure the existing backend environment in `server/.env` with:

- `MONGO_URI` — MongoDB connection string.
- `PORT` — optional; defaults to `5000`.
- `GITHUB_TOKEN` — optional GitHub API token for server-side requests.

Keep all environment values private and do not commit `.env`.

Start the services in separate terminals:

```powershell
cd server
npm start
```

```powershell
cd client
npm run dev
```

The frontend uses Vite's `/api` proxy to reach `http://localhost:5000`. The local Vite URL is normally `http://localhost:5173`.

Existing verification commands:

```powershell
cd client
npm run build
npm run lint
```

```powershell
cd server
npm test
```

## Important API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | API health/status response |
| `POST` | `/api/repos/import` | Import/analyze a public GitHub URL; JSON body `{ "githubUrl": "https://github.com/owner/repository" }` |
| `GET` | `/api/repos?page=1&limit=20` | Paginated saved repositories |
| `GET` | `/api/repos/:id` | Stored repository analysis |
| `DELETE` | `/api/repos/:id` | Delete a RepoLens repository and its associated notes |
| `POST` | `/api/repos/:id/notes` | Create note with `{ "type": "Finding", "title": "...", "content": "..." }` |
| `GET` | `/api/repos/:id/notes` | List a repository's notes |
| `DELETE` | `/api/notes/:id` | Delete an individual note |

Successful responses use `{ "success": true, ... }`; errors use `{ "success": false, "error": { "message": "...", "code": "..." } }` where applicable. Repository deletion removes RepoLens database records only; it does not delete anything from GitHub.

## Database overview

- **Repo** documents store GitHub identity, metadata, language statistics, file-tree entries, dependencies, imports, analysis limits, TODO/FIXME counts, and timestamps.
- **Note** documents reference a Repo ObjectId and store category (`Finding`, `Decision`, or `Bug`), title (up to 160 characters), content (up to 10,000 characters), and timestamps.
- Repository deletion attempts a MongoDB transaction for repository and note cleanup; on transaction-unsupported deployments, the backend uses ordered note-then-repository deletion. The fallback is not atomic.

## Known limitations and QA status

- Only public HTTPS GitHub repository URLs are supported.
- Analysis limits are 5,000 tree entries, 100 JS/TS source files, 25 `package.json` files, and 256 KB per analyzed file.
- Static imports and TODO/FIXME counts are pattern-based and may miss or misread syntax.
- Dependency analysis reads `package.json`, not other language/package manager manifests.
- Code0's QA backend suite passed 17 tests across 2 suites; the client production build succeeded with 2,292 modules transformed.
- A valid `octocat/Spoon-Knife` import returned `GITHUB_UNAVAILABLE`.
- Browser automation was unavailable. Responsive testing at 1440 × 900, 1366 × 768, and 390 × 844, UI Markdown download, and UI repository deletion/cascade were not completed by Code0 QA.
- The developer separately reported manually confirming repository deletion after restoring the MongoDB connection; this was not a Code0 live test.
- RepoLens is currently a local project. No deployment is claimed.

## AI-assisted development roles

- **Code0:** Frontend development and subsequent read-only QA.
- **Codex:** Backend development and debugging, including repository deletion and associated-note cleanup.
- **Antigravity:** Recent dark glassmorphism UI redesign and README creation.

These tool roles are distinct; work is not attributed to a different tool than the one identified for it.

## Suggested demonstration sequence

1. Start the backend and frontend locally and show the dashboard.
2. Import a valid public GitHub repository; explain duplicate handling and the bounded nature of the analysis.
3. Open its detail view and inspect repository metadata, language statistics, dependencies, static imports, TODO/FIXME markers, and expandable file tree.
4. Add one Finding, one Decision, and one Bug note; refresh the detail view to show persistence.
5. Export the Markdown report and review its analysis and knowledge-log sections.
6. If demonstrating deletion, use a disposable RepoLens repository only: create a temporary note, confirm deletion in the UI, and show that the RepoLens record and associated notes are removed. Do not imply this deletes the GitHub project.

## Final submission checklist

- [ ] Confirm author/institution details and replace the README repository URL placeholder if appropriate.
- [ ] Run `npm run build` in `client/`.
- [ ] Run `npm test` in `server/`.
- [ ] Run the app locally with private environment variables configured outside source control.
- [ ] If screenshots are required, capture genuine application screenshots; none are currently verified or included.
- [ ] If a live demo is required, arrange and verify it separately; this project is not documented as deployed.
- [ ] Review the QA report's blocked items and avoid presenting them as passed.
- [ ] Use only disposable RepoLens data for any destructive demonstration.
