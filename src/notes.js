const dayjs = require("dayjs");
const express = require("express");
const _ = require("lodash");
const { v4: uuid } = require("uuid");
const { validate } = require("./validate");

const PUBLIC_FIELDS = ["id", "title", "body", "tags", "done", "createdAt", "updatedAt"];
const publicNote = (note) => _.pick(note, PUBLIC_FIELDS);

function noteRoutes({ store }) {
  const router = express.Router();

  router.param("id", (req, res, next, id) => {
    req.note = store.findNote(req.userId, id);
    return req.note ? next() : res.status(404).json({ error: "No such note" });
  });

  router.get("/", validate("noteQuery", "query"), (req, res) => {
    const { tag, search, since, sort, order, page, limit } = req.valid;
    const wanted = store.notesOf(req.userId).filter((note) => {
      if (tag && !note.tags.includes(tag)) return false;
      if (since && dayjs(note.createdAt).isBefore(dayjs(since))) return false;
      return !search || `${note.title}\n${note.body}`.toLowerCase().includes(search.toLowerCase());
    });
    const sorted = _.orderBy(wanted, [sort, "id"], [order, "asc"]);
    const shown = _.chunk(sorted, limit)[page - 1] || [];
    res.json({ total: wanted.length, page, limit, notes: shown.map(publicNote) });
  });

  router.get("/tags", (req, res) => {
    const tags = _.countBy(_.flatMap(store.notesOf(req.userId), "tags"));
    res.json(_.orderBy(_.map(tags, (count, tag) => ({ tag, count })), ["count", "tag"], ["desc", "asc"]));
  });

  router.post("/", validate("newNote"), (req, res) => {
    const now = dayjs().toISOString();
    const { title, body, tags } = req.valid;
    const note = { id: uuid(), userId: req.userId, title, body, tags: _.uniq(tags), done: false, createdAt: now, updatedAt: now };
    store.addNote(note);
    res.status(201).location(`/notes/${note.id}`).json(publicNote(note));
  });

  router.get("/:id", (req, res) => res.json(publicNote(req.note)));

  router.patch("/:id", validate("noteChanges"), (req, res) => {
    const changes = { ...req.valid, updatedAt: dayjs().toISOString() };
    if (changes.tags) changes.tags = _.uniq(changes.tags);
    store.updateNote(req.userId, req.note.id, changes);
    res.json(publicNote({ ...req.note, ...changes }));
  });

  router.delete("/:id", (req, res) => {
    store.removeNote(req.userId, req.note.id);
    res.status(204).end();
  });

  return router;
}

module.exports = { noteRoutes };
