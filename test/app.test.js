const assert = require("node:assert/strict");
const { test } = require("node:test");
const { startApi } = require("./support/api");

test("health works without logging in, and requests are logged", async (t) => {
  const api = startApi(t);
  const { body } = await api.request.get("/health").expect(200);
  assert.deepEqual(body, { status: "ok" });
  assert.deepEqual(api.logged, ["GET /health 200\n"]);
});

test("responses have security headers and do not name the framework", async (t) => {
  const { headers } = await startApi(t).request.get("/health");
  assert.equal(headers["x-content-type-options"], "nosniff");
  assert.match(headers["content-security-policy"], /default-src 'self'/);
  assert.match(headers["strict-transport-security"], /max-age=\d+/);
  assert.equal(headers["x-powered-by"], undefined);
});

test("only the allowed origin gets CORS headers", async (t) => {
  const allowedOrigin = "https://notes.example";
  const open = await startApi(t, { allowedOrigin }).request.get("/health").set("Origin", allowedOrigin);
  assert.equal(open.headers["access-control-allow-origin"], allowedOrigin);
  const closed = await startApi(t).request.get("/health").set("Origin", allowedOrigin);
  assert.equal(closed.headers["access-control-allow-origin"], undefined);
});

test("unknown routes and broken JSON get a JSON error", async (t) => {
  const api = startApi(t);
  const missing = await api.request.get("/nope/nothing").expect(404);
  assert.deepEqual(missing.body, { error: "No such route" });
  const broken = await api.request.post("/auth/login").set("Content-Type", "application/json").send("{oops").expect(400);
  assert.equal(typeof broken.body.error, "string");
});
