const fs = require("fs");
const path = require("path");
const low = require("lowdb");
const FileSync = require("lowdb/adapters/FileSync");

/** Opens the JSON file that holds all users and notes, and creates it when it is missing. */
function openStore(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = low(new FileSync(file));
  db.defaults({ users: [], notes: [] }).write();

  return {
    findUser: (username) => db.get("users").find({ username }).value(),
    addUser: (user) => db.get("users").push(user).write(),

    notesOf: (userId) => db.get("notes").filter({ userId }).cloneDeep().value(),
    findNote: (userId, id) => db.get("notes").find({ userId, id }).cloneDeep().value(),
    addNote: (note) => db.get("notes").push(note).write(),
    updateNote: (userId, id, changes) => db.get("notes").find({ userId, id }).assign(changes).write(),
    removeNote: (userId, id) => db.get("notes").remove({ userId, id }).write(),
  };
}

module.exports = { openStore };
