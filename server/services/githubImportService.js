const axios = require("axios");
const { buildFileTree, extractDependencies, analyzeSourceFiles, isSafeRepositoryPath, selectAnalysisFiles } = require("./analyzerService");

const API_BASE = "https://api.github.com";
const RAW_BASE = "https://raw.githubusercontent.com";
const MAX_TREE_FILES = 5000;
const MAX_CONTENT_BYTES = 256 * 1024;
const MAX_TREE_RESPONSE_BYTES = 20 * 1024 * 1024;

class ImportError extends Error {
    constructor(message, statusCode = 400, code = "IMPORT_ERROR") {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
    }
}

function parsePublicRepositoryUrl(input) {
    if (typeof input !== "string" || input.length > 2048) {
        throw new ImportError("Provide a valid public GitHub repository URL.");
    }
    let url;
    try { url = new URL(input); } catch { throw new ImportError("Provide a valid public GitHub repository URL."); }
    if (url.protocol !== "https:" || url.hostname.toLowerCase() !== "github.com" || url.username || url.password || url.search || url.hash) {
        throw new ImportError("Only public https://github.com/{owner}/{repository} URLs are supported.");
    }
    const rawParts = url.pathname.split("/").filter(Boolean);
    if (rawParts.length !== 2) throw new ImportError("GitHub URL must contain exactly an owner and repository name.");
    let [owner, repo] = rawParts;
    try { owner = decodeURIComponent(owner); repo = decodeURIComponent(repo); } catch { throw new ImportError("Repository URL contains invalid encoding."); }
    if (repo.endsWith(".git")) repo = repo.slice(0, -4);
    if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(owner) ||
        !/^[A-Za-z0-9_.-]{1,100}$/.test(repo) || repo === "." || repo === ".." || repo.includes("..")) {
        throw new ImportError("GitHub owner or repository name is invalid.");
    }
    return { owner, repo, githubUrl: `https://github.com/${owner}/${repo}` };
}

function githubHeaders() {
    const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "RepoLens" };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    return headers;
}

async function requestApi(path) {
    try {
        const response = await axios.get(`${API_BASE}${path}`, {
            headers: githubHeaders(), timeout: 12000, maxRedirects: 0,
            maxContentLength: MAX_TREE_RESPONSE_BYTES, validateStatus: () => true
        });
        if (response.status >= 200 && response.status < 300) return response.data;
        if (response.status === 404) throw new ImportError("Repository or requested GitHub data was not found. Check the URL and confirm the repository is public.", 404, "GITHUB_NOT_FOUND");
        if (response.status === 403 && response.headers["x-ratelimit-remaining"] === "0") throw new ImportError("GitHub API rate limit reached. Try again later or configure a GitHub token on the server.", 429, "GITHUB_RATE_LIMIT");
        if (response.status === 401) throw new ImportError("GitHub rejected the server API token. Check the server configuration.", 502, "GITHUB_AUTH_ERROR");
        if (response.status === 403) throw new ImportError("GitHub denied this API request. Check the repository and API rate limit.", 403, "GITHUB_FORBIDDEN");
        throw new ImportError("GitHub could not complete the repository request.", 502, "GITHUB_API_ERROR");
    } catch (error) {
        if (error instanceof ImportError) throw error;
        throw new ImportError("GitHub is temporarily unavailable. Try again later.", 502, "GITHUB_UNAVAILABLE");
    }
}

async function fetchRawFile(owner, repo, branch, path) {
    if (!isSafeRepositoryPath(path)) return null;
    const encodedBranch = encodeURIComponent(branch);
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    try {
        const response = await axios.get(`${RAW_BASE}/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodedBranch}/${encodedPath}`, {
            headers: { "User-Agent": "RepoLens" }, timeout: 10000, maxRedirects: 0,
            maxContentLength: MAX_CONTENT_BYTES, responseType: "text", validateStatus: () => true
        });
        if (response.status !== 200 || Buffer.byteLength(response.data, "utf8") > MAX_CONTENT_BYTES) return null;
        return response.data;
    } catch { return null; }
}

async function mapWithConcurrency(items, concurrency, mapper) {
    const results = new Array(items.length);
    let next = 0;
    const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
        while (true) {
            const index = next++;
            if (index >= items.length) return;
            results[index] = await mapper(items[index]);
        }
    });
    await Promise.all(workers);
    return results;
}

async function importPublicRepository(input) {
    const target = parsePublicRepositoryUrl(input);
    const repoPath = `/repos/${encodeURIComponent(target.owner)}/${encodeURIComponent(target.repo)}`;
    const metadata = await requestApi(repoPath);
    if (metadata.private) throw new ImportError("Private repositories are not supported.", 403, "PRIVATE_REPOSITORY");
    if (!metadata.default_branch) throw new ImportError("This repository does not have a default branch to analyze.", 422, "MISSING_DEFAULT_BRANCH");

    const [languages, treeResponse] = await Promise.all([
        requestApi(`${repoPath}/languages`),
        requestApi(`${repoPath}/git/trees/${encodeURIComponent(metadata.default_branch)}?recursive=1`)
    ]);
    const allFiles = (Array.isArray(treeResponse.tree) ? treeResponse.tree : [])
        .filter(item => isSafeRepositoryPath(item.path) && (item.type === "blob" || item.type === "tree"));
    const clippedTree = allFiles.slice(0, MAX_TREE_FILES);
    const selected = selectAnalysisFiles(clippedTree);
    const requestedFiles = [...new Set([...selected.packages, ...selected.source])];
    const contents = await mapWithConcurrency(requestedFiles, 5, async file => ({
        path: file.path,
        content: await fetchRawFile(target.owner, target.repo, metadata.default_branch, file.path)
    }));

    const packageContents = Object.fromEntries(contents.filter(file => file.content !== null && file.path.split("/").at(-1) === "package.json").map(file => [file.path, file.content]));
    const analyzed = analyzeSourceFiles(contents.filter(file => file.content !== null && /\.(?:[cm]?[jt]sx?)$/i.test(file.path)));
    return {
        name: metadata.name,
        fullName: metadata.full_name,
        description: metadata.description || "",
        githubUrl: target.githubUrl,
        owner: metadata.owner?.login || target.owner,
        defaultBranch: metadata.default_branch,
        languages,
        fileTree: buildFileTree(clippedTree),
        dependencies: extractDependencies(packageContents),
        imports: analyzed.imports,
        todoCount: analyzed.todoCount,
        fixmeCount: analyzed.fixmeCount,
        analyzedAt: new Date(),
        analysisLimits: {
            ...selected.limits,
            maxTreeEntries: MAX_TREE_FILES,
            treeWasTruncated: Boolean(treeResponse.truncated) || allFiles.length > MAX_TREE_FILES,
            sourceFilesInspected: analyzed.inspectedSourceFiles,
            limitations: [
                "Analysis inspects at most the first 100 JavaScript and TypeScript files and 25 package.json files, each up to 256 KB.",
                "TODO and FIXME counts use simple comment patterns and can miss or misread unusual syntax.",
                "Static import extraction is pattern-based; imports are not resolved, and this tool does not automatically detect bugs."
            ]
        }
    };
}

module.exports = { ImportError, importPublicRepository, parsePublicRepositoryUrl };
