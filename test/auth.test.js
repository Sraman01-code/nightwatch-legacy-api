const assert = require("node:assert/strict");
const fs = require("node:fs");
const { test } = require("node:test");
const jwt = require("jsonwebtoken");
const { newSecret, startApi } = require("./support/api");

test("a user can register once, and the password is not stored", async (t) => {
  const api = startApi(t);
  const credentials = { username: "Ada", password: newSecret() };
  const { body } = await api.request.post("/auth/register").send(credentials).expect(201);
  assert.match(body.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(body.username, "ada");
  await api.request.post("/auth/register").send(credentials).expect(409);
  assert.ok(!fs.readFileSync(api.file, "utf8").includes(credentials.password));
});

test("bad credentials are refused with all reasons", async (t) => {
  const api = startApi(t);
  const { body } = await api.request.post("/auth/register").send({ username: "a!", password: "short" }).expect(400);
  assert.equal(body.error, "Invalid request");
  assert.ok(body.details.length >= 2);
});

test("logging in needs the right password", async (t) => {
  const api = startApi(t);
  const user = await api.logIn("ada");
  assert.equal(jwt.verify(user.token, api.jwtSecret).username, "ada");
  for (const username of ["ada", "nobody"]) {
    const { body } = await api.request.post("/auth/login").send({ username, password: newSecret() }).expect(401);
    assert.deepEqual(body, { error: "Wrong username or password" });
  }
});

test("notes need a valid token that has not expired", async (t) => {
  const api = startApi(t);
  const errorFor = async (authorization) => {
    const { body } = await api.request.get("/notes").set("Authorization", authorization).expect(401);
    return body.error;
  };
  assert.equal(await errorFor(""), "Log in first");
  assert.equal(await errorFor("Bearer nonsense"), "The token is not valid");
  assert.equal(await errorFor(`Bearer ${jwt.sign({}, newSecret(), { subject: "x" })}`), "The token is not valid");
  assert.equal(await errorFor(`Bearer ${jwt.sign({}, api.jwtSecret, { subject: "x", expiresIn: -10 })}`), "The token has expired");
});
