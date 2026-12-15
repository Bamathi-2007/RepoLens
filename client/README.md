# RepoLens client

RepoLens is an editorial-style repository journal. The client imports public GitHub repositories through the existing Express API, displays its bounded static analysis, and keeps Finding, Decision, and Bug notes with each repository.

## Run locally

Install client dependencies in this directory, then run:

```powershell
npm run dev
```

The Vite development server proxies `/api` requests to `http://localhost:5000`. Start the existing API separately from `..\server` and configure its existing environment variables there as needed. The client does not contain database credentials or call GitHub directly.

Build and lint the client with:

```powershell
npm run build
npm run lint
```

## Workflows

- The dashboard validates and imports public `https://github.com/{owner}/{repository}` URLs, then lists saved repositories using the API's page metadata.
- A repository detail page loads its stored analysis and knowledge log from the API. Notes can be created or permanently deleted; deletion asks for confirmation.
- **Export Markdown** downloads the currently loaded repository analysis and notes as a `.md` report.

The analysis is bounded and pattern-based. It reports language byte counts, a file tree, package dependencies, extracted static imports, and comment-pattern TODO/FIXME counts; it does not semantically analyze code or automatically detect bugs.
