const express = require("express");
const { deleteNote } = require("../controllers/noteController");

const router = express.Router();
router.delete("/:id", deleteNote);

module.exports = router;
