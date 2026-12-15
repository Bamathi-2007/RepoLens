
# RepoLens

### Understand any codebase. Keep every discovery.

RepoLens is a MERN-stack application that helps developers inspect public GitHub repositories and preserve useful technical knowledge in one place. Import a repository to explore its structure, review language usage and dependencies, identify TODO/FIXME markers, and record findings, decisions, and bugs as knowledge notes.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [API Reference](#api-reference)
- [Repository Analysis](#repository-analysis)
- [Testing and Verification](#testing-and-verification)
- [AI-Assisted Development](#ai-assisted-development)
- [Project Demonstration](#project-demonstration)
- [Current Limitations](#current-limitations)
- [Future Improvements](#future-improvements)
- [Author](#author)

---

## Overview

Understanding an unfamiliar codebase often requires switching between repository files, dependency manifests, issue trackers, and personal notes. RepoLens brings several initial codebase-inspection tasks into a single dashboard.

A user can import a public GitHub repository, inspect the information extracted by RepoLens, and save important observations as structured notes. The application is intended as a lightweight repository-understanding and knowledge-capture tool.

## Features

### Repository Management
- Import a public GitHub repository using its GitHub URL.
- Persist imported repository information in MongoDB.
- View imported repositories from the dashboard.
- Open a repository's analysis details.
- Delete a repository.

### Repository Insights
- Browse the repository's file and folder tree.
- View detected programming-language distribution.
- Inspect dependencies extracted from `package.json` files.
- View statically detected JavaScript and TypeScript imports.
- Find TODO and FIXME markers in supported source files.

### Knowledge Notes
- Create notes associated with a repository.
- Organize notes by type:
  - **Finding** — an observation about the codebase.
  - **Decision** — a technical choice and its reasoning.
  - **Bug** — a defect or issue that needs attention.
- View saved notes and remove notes when they are no longer needed.

### Additional
- Export repository analysis as a Markdown report.
- Use a responsive interface designed for desktop and smaller screens.

---

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, Vite, React Router |
| HTTP communication | Axios |
| Icons | Lucide React |
| Backend | Node.js, Express |
| Database | MongoDB Atlas, Mongoose |
| External API | GitHub REST API |
| Testing | Jest, Supertest |

---

## Architecture

RepoLens follows a client-server architecture.

```text
                  ┌─────────────────────────┐
                  │       React Client      │
                  │   React Router + Axios  │
                  └────────────┬────────────┘
                               │ HTTP / JSON
                               ▼
                  ┌─────────────────────────┐
                  │      Express Server     │
                  │       REST APIs         │
                  └───────┬─────────┬───────┘
                          │         │
               ┌──────────▼───┐  ┌──▼────────────────┐
               │ MongoDB Atlas│  │ GitHub REST API   │
               │ Repository & │  │ Public repository │
               │ Notes data   │  │ information       │
               └──────────────┘  └───────────────────┘
```

### Request Flow

1. The user imports a public GitHub repository through the React interface.
2. The frontend sends the repository URL to the Express API.
3. The backend retrieves the available repository information from GitHub.
4. RepoLens analyzes the retrieved repository data within its configured limits.
5. Repository information and associated notes are stored in MongoDB.
6. The frontend retrieves and displays the saved information through REST endpoints.

---

## Project Structure

The application is divided into two main parts:

```text
RepoLens/
├── client/          # React + Vite frontend
├── server/          # Express + MongoDB backend
├── README.md
├── CODE0_LOG.md
├── TESTING_REPORT.md
└── SUBMISSION_NOTES.md
```

The `client` directory contains the frontend application. The `server` directory contains the backend API, repository analysis logic, database integration, and backend tests.

---

## Getting Started

### Prerequisites

Install the following before running the application:

- Node.js (LTS recommended)
- npm
- A MongoDB Atlas database or another MongoDB connection
- Internet access for importing public GitHub repositories

### Clone the Repository

```bash
git clone https://github.com/Bamathi-2007/RepoLens.git
cd RepoLens
```

### Install Dependencies

Install the frontend and backend dependencies separately:

```bash
cd server
npm install
```

```bash
cd ../client
npm install
```

---

## Environment Configuration

Create a `.env` file inside the `server` directory.

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
```

Replace `your_mongodb_connection_string` with your own MongoDB connection string.

**Important:** Do not commit `.env` files, database credentials, API tokens, or other secrets to GitHub.

---

## Running the Application

Open two terminals from the project root.

### 1. Start the Backend

```bash
cd server
npm run dev
```

The backend is configured to run at:

```text
http://localhost:5000
```

Health check:

```text
GET http://localhost:5000/api/health
```

### 2. Start the Frontend

```bash
cd client
npm run dev
```

Vite displays the local frontend URL in the terminal (typically `http://localhost:5173`).

Keep both terminals running while using the application.

---

## API Reference

Base URL:

```text
http://localhost:5000
```

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check backend health |
| POST | `/api/repos/import` | Import a public GitHub repository |
| GET | `/api/repos` | Retrieve imported repositories |
| GET | `/api/repos/:id` | Retrieve one repository and its analysis |
| DELETE | `/api/repos/:id` | Delete a repository |
| POST | `/api/repos/:id/notes` | Create a knowledge note for a repository |
| GET | `/api/repos/:id/notes` | Retrieve notes for a repository |
| DELETE | `/api/notes/:id` | Delete a knowledge note |

### Import a Repository

**Request**

```http
POST /api/repos/import
Content-Type: application/json
```

```json
{
  "githubUrl": "https://github.com/owner/repository"
}
```

The backend processes the public repository and saves the resulting repository information.

### Create a Knowledge Note

**Request**

```http
POST /api/repos/:id/notes
Content-Type: application/json
```

```json
{
  "type": "Finding",
  "title": "Authentication flow",
  "content": "Document the relevant authentication behavior."
}
```

Supported note types are `Finding`, `Decision`, and `Bug`.

---

## Repository Analysis

RepoLens performs bounded, static inspection of repository data. It is designed to provide useful navigation and discovery information, not to execute or fully understand arbitrary source code.

Current analysis limits:

| Analysis area | Configured limit / behavior |
|---|---|
| Repository tree | Up to 5,000 entries |
| JavaScript / TypeScript source inspection | Up to 100 source files |
| `package.json` manifests | Up to 25 manifests |
| Individual file size | Up to 256 KB |
| Imports | Static pattern-based detection |
| TODO / FIXME | Marker search in supported source files |

### Important Interpretation

- Language statistics are based on the language information available to the application.
- Dependency information is extracted from supported `package.json` manifests.
- Import detection uses static pattern matching; it is not a complete compiler or semantic dependency analysis.
- TODO/FIXME results depend on the files and markers that fall within the analysis limits.
- Large repositories may have content beyond the configured inspection limits.

---

## Testing and Verification

The project was tested through backend automated tests, a frontend production build, API/database checks, and manual interface checks.

### Automated Checks

- Backend test suites: **2**
- Backend tests passing: **17**
- Frontend production build: **passed**
- Production build processed 2,292 modules.

### Manual Verification

The following application flows were manually checked:

- Backend health endpoint.
- MongoDB Atlas connection.
- Importing a public GitHub repository and persisting it.
- Viewing imported repository information.
- Duplicate repository import behavior.
- Knowledge-note creation and persistence.
- Knowledge-note deletion.
- Repository deletion.
- Main interface and responsive layouts at desktop and mobile viewport sizes.

### QA Notes

A later automated attempt to import another public repository encountered a `GITHUB_UNAVAILABLE` response during a temporary GitHub/network availability issue. This does not change the result of the earlier successful import and persistence check.

Code0's automated browser run also encountered a Chrome DevTools startup issue (`Chrome DevToolsActivePort`), which prevented reliable automated browser-console capture. The interface and responsive behavior were separately checked manually.

For additional test details, see [TESTING_REPORT.md](./TESTING_REPORT.md).

---

## AI-Assisted Development

AI development tools were used as assistants during implementation, debugging, interface refinement, and quality checks. The project was reviewed and tested as part of the development process; AI-generated output was not treated as automatically correct.

| Tool | Role in the project |
|---|---|
| Codex | Assisted with backend implementation and debugging. |
| Code0 | Assisted with frontend development and read-only quality-assurance tasks. |
| Antigravity | Assisted with frontend visual redesign and project documentation. |

### Code0 Experience

Code0 was used as a development and QA assistant. Its work included frontend-related assistance and checks against the existing application. Automated checks were useful for identifying issues, but some browser automation was limited by the local Chrome DevTools startup problem described in the testing section.

For a more detailed account of Code0 usage, refer to [CODE0_LOG.md](./CODE0_LOG.md).

---

## Project Demonstration

A recorded walkthrough of RepoLens is available here:

[Watch the RepoLens Live Demo](https://drive.google.com/file/d/1u07LdF5-wRaIgG65-u6KFyBsWPeytWtN/view?usp=sharing)

If the video does not open, check that the Google Drive sharing permission is set to **Anyone with the link — Viewer**.

---

## Current Limitations

- Repository import currently targets public GitHub repositories.
- Analysis is static and bounded by configured file and entry limits.
- Importing and analyzing a large repository may take longer or be limited by external API availability.
- Static import detection does not resolve every language feature, alias, or dynamic import.
- The application does not execute repository code.
- Results depend on the repository data available from GitHub at import time.

---

## Future Improvements

Potential areas for future development include:

- Support for private repositories through secure GitHub authentication.
- Incremental repository refresh and re-analysis.
- More language-specific dependency and import analysis.
- Search and filtering across repository files and notes.
- Richer knowledge-note editing and organization.
- Improved analysis of large repositories.
- Deployment with production environment configuration.

---

## Author

**Bamathi G**  
B.Tech — Information Technology  
KPR Institute of Engineering and Technology

GitHub: [Bamathi-2007](https://github.com/Bamathi-2007)

---

*RepoLens — Understand any codebase. Keep every discovery.*
