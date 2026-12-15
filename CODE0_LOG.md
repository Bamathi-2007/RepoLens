# Code0 Development and QA Log

This log records Code0's known contribution and the QA activities carried out with the existing RepoLens application. It separates Code0 work from work done with Codex and Antigravity.

## AI-assisted development roles

| Tool | Actual role |
|---|---|
| **Code0** | Frontend development: React components, Axios API integration, routing, dashboard, repository analysis view, knowledge notes, and Markdown export. Code0 was later used for read-only functional QA. |
| **Codex** | Backend development and debugging, including repository deletion and associated-note cleanup. |
| **Antigravity** | Recent dark glassmorphism UI redesign and README creation. |

These are separate contributions. Code0 did not implement Codex's backend deletion work or perform Antigravity's redesign.

## Code0 QA activity record

### Application startup

- **What Code0 helped with:** Started the existing Express server and checked the existing Vite development server.
- **What was checked:** Backend startup, MongoDB Atlas connection, `/api/health`, and frontend HTTP availability.
- **Independent verification:** The backend terminal reported “MongoDB connected successfully!” and started on port 5000. `GET /api/health` returned HTTP 200 with `success: true`. An attempt to start another Vite process found an existing Vite lock; a Vite process was subsequently started with the lock bypassed, and the frontend root returned HTTP 200.
- **Outcome:** Backend and database startup passed during the QA session. Frontend HTTP delivery passed once Vite was running. The stale Vite lock was an environment/process issue, not a source change.

### Production build and automated backend tests

- **What Code0 helped with:** Ran the existing client build and backend test suite without changing application files.
- **What was checked:** Vite production compilation and Jest/Supertest tests.
- **Independent verification:** `npm run build` in `client/` completed successfully, transforming 2,292 modules. `npm test` in `server/` passed 2 suites and 17 tests.
- **Outcome:** Both automated checks passed for the QA session.

### Live API and validation checks

- **What Code0 helped with:** Exercised existing API routes directly through the local Vite `/api` proxy and backend.
- **What was checked:** Repository listing, pagination, duplicate import behavior, invalid import URL, repository detail and missing repository responses, note creation/listing/deletion, invalid/missing note IDs, invalid/missing repository IDs, and missing-resource responses for deletion.
- **Independent verification:** The repository list returned HTTP 200 and two saved repositories; the API reported two pages when requested with a limit of one. Re-importing the existing `octocat/Hello-World` record returned HTTP 200 and the duplicate-import message. Invalid GitHub URL validation returned HTTP 400. Repository detail returned HTTP 200; missing details returned 404. Invalid repository/note IDs returned 400; missing repository/note resources returned 404. Missing-repository note creation returned 404. An invalid empty note returned the expected validation error.
- **Outcome:** These exercised API responses matched the observed route/error conventions. These were HTTP/API checks, not browser UI checks.

### Temporary knowledge notes and cleanup

- **What Code0 helped with:** Created temporary notes through the existing note API, checked persisted listing, and removed only the test note IDs.
- **What was checked:** One `Finding`, one `Decision`, and one `Bug` note were created for the already-saved `octocat/Hello-World` RepoLens record, re-listed, individually deleted, and re-listed again.
- **Independent verification:** Each temporary note received a success response and appeared in the subsequent note list. Each delete returned HTTP 200. The final list contained the pre-existing note but none of the three QA notes.
- **Outcome:** Temporary notes were cleaned up and the pre-existing note was retained. No saved repository record was deleted or edited. The temporary note operations did add and then remove data associated with the existing Hello-World record; they did not alter its repository analysis record.

### Repository deletion checks

- **What Code0 helped with:** Exercised non-destructive invalid-ID and missing-resource cases for `DELETE /api/repos/:id`.
- **What was checked:** An invalid ID and a valid but nonexistent ObjectId were sent through the frontend proxy.
- **Independent verification:** Express returned HTTP 400 for the invalid ID and HTTP 404 for the missing repository. No existing repository was targeted.
- **Outcome:** Error handling was observed; successful deletion and cascade cleanup were not verified by Code0's QA session. The developer later reported manually confirming repository deletion after restoring the MongoDB connection. That is a separate developer-reported verification, not a Code0 test result.

### GitHub import availability

- **What Code0 helped with:** Attempted to import the public `octocat/Spoon-Knife` repository using the existing import route.
- **What was checked:** A valid public GitHub URL submitted through the frontend proxy.
- **Independent verification:** The API returned `GITHUB_UNAVAILABLE` with “GitHub is temporarily unavailable. Try again later.”
- **Outcome:** Import did not complete. This was recorded as an external GitHub/network availability problem; no successful import of this test repository is claimed.

### Browser and responsive QA

- **What Code0 helped with:** Attempted to make a browser available for dashboard, detail, console, and viewport review.
- **What was checked:** Browser automation availability and potential screenshot/DevTools access.
- **Independent verification:** The installed Chrome build rejected the attempted headless mode with “Multiple targets are not supported in headless mode.” A remote-debugging launch delegated to an existing browser session and did not expose a DevTools target. No Playwright, Puppeteer, or Selenium WebDriver package was installed.
- **Outcome:** Interactive browser testing and responsive review were blocked. No browser console inspection or visual viewport pass is claimed.

### Local proxy behavior and later health check

- **What Code0 helped with:** Checked that requests through the Vite origin reached Express and observed the proxy's behavior when Express was unavailable.
- **What was checked:** Proxied `GET /api/repos`, proxied DELETE validation/not-found responses, backend-offline behavior, and health endpoint status.
- **Independent verification:** During QA, proxied repository requests reached Express. With the backend intentionally stopped for a network-failure probe, the frontend proxy returned HTTP 502; the backend was then restarted and MongoDB reconnected. After the QA processes had ended, a later read-only `curl.exe -i http://127.0.0.1:5000/api/health` could not connect because nothing was then listening on port 5000.
- **Outcome:** The proxy routed requests correctly during its running test. The health endpoint returned HTTP 200 while the backend was running in the earlier QA session; the later failed check reflects the later stopped process state and is not contradictory evidence about the route implementation.

## QA scope boundary

Code0 QA did not modify source files, configuration, dependencies, or the README. Existing saved repository records were not deleted or edited. Browser interactions, responsive viewport behavior, UI Markdown download, successful UI repository deletion/cascade, and a successful GitHub import remain unverified by Code0.
