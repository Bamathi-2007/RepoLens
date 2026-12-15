const mongoose = require("mongoose");
const Note = require("../models/Note");

async function deleteNote(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: { message: "Note id is invalid." } });
        const note = await Note.findByIdAndDelete(req.params.id);
        if (!note) return res.status(404).json({ success: false, error: { message: "Note not found." } });
        return res.status(200).json({ success: true, message: "Note deleted.", data: { id: note._id } });
    } catch (error) { return next(error); }
}

module.exports = { deleteNote };
