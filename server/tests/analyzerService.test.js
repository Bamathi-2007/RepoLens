const { analyzeSourceFiles, buildFileTree, extractDependencies, extractStaticImports, isSafeRepositoryPath, selectAnalysisFiles } = require("../services/analyzerService");

describe("analyzerService", () => {
    test("builds a folder and file tree from safe paths", () => {
        expect(buildFileTree([
            { path: "src/index.js", type: "blob", size: 20 },
            { path: "README.md", type: "blob", size: 10 },
            { path: "../outside.js", type: "blob", size: 1 }
        ])).toEqual([
            { path: "README.md", type: "file", size: 10 },
            { path: "src", type: "folder", size: 0 },
            { path: "src/index.js", type: "file", size: 20 }
        ]);
    });

    test("extracts package dependencies and static imports", () => {
        expect(extractDependencies({ "package.json": JSON.stringify({ dependencies: { axios: "^1" }, devDependencies: { jest: "^30" } }) }))
            .toEqual(expect.arrayContaining([
                { name: "axios", version: "^1", type: "dependency" },
                { name: "jest", version: "^30", type: "devDependency" }
            ]));
        expect(extractStaticImports('import React from "react";\nconst x = require("./x");'))
            .toEqual(expect.arrayContaining(["react", "./x"]));
    });

    test("counts TODO and FIXME markers without claiming to detect bugs", () => {
        expect(analyzeSourceFiles([{ content: "// TODO: follow up\n/* FIXME: edge case */\nconst text = 'TODO in a string';\nimport x from 'pkg';" }]))
            .toMatchObject({ todoCount: 1, fixmeCount: 1, imports: ["pkg"], inspectedSourceFiles: 1 });
    });

    test("rejects traversal paths and applies analysis file limits", () => {
        expect(isSafeRepositoryPath("src/file.ts")).toBe(true);
        expect(isSafeRepositoryPath("src/../../secret")).toBe(false);
        const selected = selectAnalysisFiles(Array.from({ length: 110 }, (_, i) => ({ path: `src/${i}.js`, type: "blob", size: 5 })));
        expect(selected.source).toHaveLength(100);
        expect(selected.limits.sourceFiles).toBe(100);
    });
});
