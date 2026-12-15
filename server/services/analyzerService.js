const SOURCE_FILE_LIMIT = 100;
const PACKAGE_FILE_LIMIT = 25;
const MAX_ANALYZED_BYTES = 256 * 1024;

const IMPORT_PATTERNS = [
    /\bimport\s+(?:[^"'();]*?\s+from\s*)?["']([^"']+)["']/g,
    /\bexport\s+[^"'();]*?\s+from\s*["']([^"']+)["']/g,
    /\brequire\s*\(\s*["']([^"']+)["']\s*\)/g
];

function isSafeRepositoryPath(path) {
    return typeof path === "string" && path.length > 0 && !path.startsWith("/") &&
        !path.includes("\\") && !path.includes("\0") &&
        path.split("/").every(part => part && part !== "." && part !== "..");
}

function buildFileTree(tree) {
    const entries = new Map();
    for (const item of tree) {
        if (!isSafeRepositoryPath(item.path)) continue;
        const parts = item.path.split("/");
        for (let i = 1; i < parts.length; i += 1) {
            const folder = parts.slice(0, i).join("/");
            if (!entries.has(folder)) entries.set(folder, { path: folder, type: "folder", size: 0 });
        }
        if (item.type === "blob") {
            entries.set(item.path, { path: item.path, type: "file", size: Number(item.size) || 0 });
        }
    }
    return [...entries.values()].sort((a, b) => a.path.localeCompare(b.path));
}

function extractDependencies(packageJsonContents) {
    const dependencies = new Map();
    for (const [path, contents] of Object.entries(packageJsonContents)) {
        let parsed;
        try { parsed = JSON.parse(contents); } catch { continue; }
        for (const [field, type] of Object.entries({
            dependencies: "dependency",
            devDependencies: "devDependency",
            peerDependencies: "peerDependency",
            optionalDependencies: "optionalDependency"
        })) {
            for (const [name, version] of Object.entries(parsed[field] || {})) {
                dependencies.set(`${path}:${type}:${name}`, { name, version: String(version), type });
            }
        }
    }
    return [...dependencies.values()];
}

function extractStaticImports(source) {
    const found = new Set();
    for (const pattern of IMPORT_PATTERNS) {
        pattern.lastIndex = 0;
        let match;
        while ((match = pattern.exec(source)) !== null) found.add(match[1]);
    }
    return [...found];
}

function analyzeSourceFiles(files) {
    let todoCount = 0;
    let fixmeCount = 0;
    const imports = new Set();
    for (const { content } of files) {
        if (typeof content !== "string" || Buffer.byteLength(content, "utf8") > MAX_ANALYZED_BYTES) continue;
        const comments = content.match(/\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g) || [];
        for (const comment of comments) {
            todoCount += (comment.match(/\bTODO\b/gi) || []).length;
            fixmeCount += (comment.match(/\bFIXME\b/gi) || []).length;
        }
        for (const value of extractStaticImports(content)) imports.add(value);
    }
    return { todoCount, fixmeCount, imports: [...imports], inspectedSourceFiles: files.length };
}

function selectAnalysisFiles(tree) {
    const safeFiles = tree.filter(item => item.type === "blob" && isSafeRepositoryPath(item.path));
    const packages = safeFiles.filter(item => item.path.split("/").at(-1) === "package.json").slice(0, PACKAGE_FILE_LIMIT);
    const source = safeFiles.filter(item => /\.(?:[cm]?[jt]sx?)$/i.test(item.path) && item.size <= MAX_ANALYZED_BYTES).slice(0, SOURCE_FILE_LIMIT);
    return { packages, source, limits: { sourceFiles: SOURCE_FILE_LIMIT, packageFiles: PACKAGE_FILE_LIMIT, bytesPerFile: MAX_ANALYZED_BYTES } };
}

module.exports = { analyzeSourceFiles, buildFileTree, extractDependencies, extractStaticImports, isSafeRepositoryPath, selectAnalysisFiles };
