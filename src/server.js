const { createApp } = require("./app");
const { openStore } = require("./store");

const { JWT_SECRET: jwtSecret, ALLOWED_ORIGIN: allowedOrigin, DATA_FILE: dataFile = "data/notes.json", PORT: port = 3000 } = process.env;
if (!jwtSecret) throw new Error("Set JWT_SECRET to a long random string");

createApp({ store: openStore(dataFile), jwtSecret, allowedOrigin }).listen(port, () => {
  console.log(`Notes API on http://localhost:${port}`);
});
