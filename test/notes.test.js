const assert = require("node:assert/strict");
const { test } = require("node:test");
const { openStore } = require("../src/store");
const { startApi } = require("./support/api");

const titles = ({ body }) => body.notes.map(({ title }) => title);

test("a note can be created, read, changed and deleted", async (t) => {
  const ada = await startApi(t).logIn("ada");
  const created = await ada.post("/notes").send({ title: "  Milk ", tags: ["Shop", "shop", "home"] }).expect(201);
  const note = created.body;
  assert.equal(created.headers.location, `/notes/${note.id}`);
  assert.deepEqual([note.title, note.body, note.tags, note.done], ["Milk", "", ["shop", "home"], false]);
  assert.equal(new Date(note.createdAt).toISOString(), note.createdAt);
  assert.equal(note.userId, undefined);

  const changed = await ada.patch(`/notes/${note.id}`).send({ done: true, title: "Oat milk" }).expect(200);
  assert.deepEqual([changed.body.title, changed.body.done, changed.body.tags], ["Oat milk", true, note.tags]);
  assert.ok(changed.body.updatedAt >= note.updatedAt);
  assert.deepEqual((await ada.get(`/notes/${note.id}`).expect(200)).body, changed.body);

  await ada.delete(`/notes/${note.id}`).expect(204);
  await ada.get(`/notes/${note.id}`).expect(404);
});

test("invalid notes are refused", async (t) => {
  const ada = await startApi(t).logIn("ada");
  await ada.post("/notes").send({}).expect(400);
  await ada.post("/notes").send({ title: "x".repeat(121) }).expect(400);
  await ada.post("/notes").send({ title: "ok", admin: true }).expect(400);
  const { body } = await ada.post("/notes").send({ title: "ok" }).expect(201);
  await ada.patch(`/notes/${body.id}`).send({}).expect(400);
  await ada.get("/notes?limit=1000").expect(400);
});

test("users only reach their own notes", async (t) => {
  const api = startApi(t);
  const [ada, bob] = [await api.logIn("ada"), await api.logIn("bob")];
  const { body } = await ada.post("/notes").send({ title: "Secret" }).expect(201);
  for (const call of [bob.get, bob.delete, (url) => bob.patch(url).send({ done: true })]) {
    await call(`/notes/${body.id}`).expect(404);
  }
  assert.deepEqual(titles(await bob.get("/notes")), []);
  assert.deepEqual(titles(await ada.get("/notes")), ["Secret"]);
});

test("the list can be filtered, sorted and paged", async (t) => {
  const ada = await startApi(t).logIn("ada");
  for (const [title, tags] of [["Banana bread", ["food"]], ["Apple pie", ["food", "sweet"]], ["Call Bob", []]]) {
    await ada.post("/notes").send({ title, tags }).expect(201);
  }
  assert.deepEqual(titles(await ada.get("/notes?sort=title&order=asc")), ["Apple pie", "Banana bread", "Call Bob"]);
  assert.deepEqual(titles(await ada.get("/notes?tag=FOOD&sort=title&order=desc")), ["Banana bread", "Apple pie"]);
  assert.deepEqual(titles(await ada.get("/notes?search=bob")), ["Call Bob"]);
  assert.deepEqual(titles(await ada.get("/notes?since=2999-01-01")), []);

  const second = await ada.get("/notes?sort=title&order=asc&limit=2&page=2");
  assert.deepEqual([second.body.total, second.body.page, titles(second)], [3, 2, ["Call Bob"]]);
  assert.deepEqual((await ada.get("/notes/tags")).body, [{ tag: "food", count: 2 }, { tag: "sweet", count: 1 }]);
});

test("notes are still there after a restart", async (t) => {
  const api = startApi(t);
  const ada = await api.logIn("ada");
  await ada.post("/notes").send({ title: "Keep me" }).expect(201);
  const { id } = openStore(api.file).findUser("ada");
  assert.deepEqual(openStore(api.file).notesOf(id).map(({ title }) => title), ["Keep me"]);
});
