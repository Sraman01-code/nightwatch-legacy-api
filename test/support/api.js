const { randomBytes } = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const request = require("supertest");
const { createApp } = require("../../src/app");
const { openStore } = require("../../src/store");

const newSecret = () => randomBytes(24).toString("hex");

/** The API with an empty store in a temporary file. */
function startApi(t, options = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "notes-api-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "notes.json");
  const logged = [];
  const jwtSecret = newSecret();
  const app = createApp({ store: openStore(file), jwtSecret, logStream: { write: (line) => logged.push(line) }, ...options });

  /** Registers a user, logs in and returns request functions that send the token. */
  async function logIn(username) {
    const credentials = { username, password: newSecret() };
    await request(app).post("/auth/register").send(credentials).expect(201);
    const { body } = await request(app).post("/auth/login").send(credentials).expect(200);
    const send = (method) => (url) => request(app)[method](url).set("Authorization", `Bearer ${body.token}`);
    return { token: body.token, get: send("get"), post: send("post"), patch: send("patch"), delete: send("delete") };
  }

  return { app, file, jwtSecret, logged, logIn, request: request(app) };
}

module.exports = { newSecret, startApi };
