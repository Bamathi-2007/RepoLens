const express = require("express");
const { addNote, deleteRepo, getRepo, importRepo, listNotes, listRepos } = require("../controllers/repoController");

const router = express.Router();
router.post("/import", importRepo);
router.get("/", listRepos);
router.get("/:id", getRepo);
router.delete("/:id", deleteRepo);
router.post("/:id/notes", addNote);
router.get("/:id/notes", listNotes);

module.exports = router;
