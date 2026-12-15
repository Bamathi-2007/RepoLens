const mongoose = require("mongoose");

const fileTreeEntrySchema = new mongoose.Schema({
    path: { type: String, required: true },
    type: { type: String, enum: ["file", "folder"], required: true },
    size: { type: Number, default: 0 }
}, { _id: false });

const dependencySchema = new mongoose.Schema({
    name: { type: String, required: true },
    version: { type: String, default: "*" },
    type: { type: String, enum: ["dependency", "devDependency", "peerDependency", "optionalDependency"], required: true }
}, { _id: false });

const repoSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    fullName: { type: String, required: true, trim: true, unique: true },
    description: { type: String, default: "" },
    githubUrl: { type: String, required: true, unique: true, index: true },
    owner: { type: String, required: true },
    defaultBranch: { type: String, required: true },
    languages: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    fileTree: { type: [fileTreeEntrySchema], default: [] },
    dependencies: { type: [dependencySchema], default: [] },
    imports: { type: [String], default: [] },
    analysisLimits: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    todoCount: { type: Number, default: 0, min: 0 },
    fixmeCount: { type: Number, default: 0, min: 0 },
    analyzedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.models.Repo || mongoose.model("Repo", repoSchema);
