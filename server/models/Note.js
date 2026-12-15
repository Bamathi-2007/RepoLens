const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema({
    repo: { type: mongoose.Schema.Types.ObjectId, ref: "Repo", required: true, index: true },
    type: { type: String, enum: ["Finding", "Decision", "Bug"], required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    content: { type: String, required: true, trim: true, maxlength: 10000 }
}, { timestamps: true });

module.exports = mongoose.models.Note || mongoose.model("Note", noteSchema);
