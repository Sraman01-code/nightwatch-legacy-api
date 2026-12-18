const { randomBytes, scrypt, timingSafeEqual } = require("crypto");
const { promisify } = require("util");
const express = require("express");
const jwt = require("jsonwebtoken");
const { v4: uuid } = require("uuid");
const { validate } = require("./validate");

const hash = promisify(scrypt);
const KEY_LENGTH = 64;

function authRoutes({ store, jwtSecret, tokenLifetime }) {
  const router = express.Router();

  router.post("/register", validate("credentials"), async (req, res, next) => {
    try {
      const { username, password } = req.valid;
      const salt = randomBytes(16).toString("hex");
      const passwordHash = (await hash(password, salt, KEY_LENGTH)).toString("hex");
      if (store.findUser(username)) return res.status(409).json({ error: "That username is taken" });
      const user = { id: uuid(), username, salt, passwordHash };
      store.addUser(user);
      return res.status(201).json({ id: user.id, username });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/login", validate("credentials"), async (req, res, next) => {
    try {
      const { username, password } = req.valid;
      const user = store.findUser(username);
      // Hashes for unknown users too, so the response time does not tell which names exist.
      const given = await hash(password, user ? user.salt : "none", KEY_LENGTH);
      const isRight = user && timingSafeEqual(given, Buffer.from(user.passwordHash, "hex"));
      if (!isRight) return res.status(401).json({ error: "Wrong username or password" });
      const token = jwt.sign({ username }, jwtSecret, { subject: user.id, expiresIn: tokenLifetime });
      return res.json({ token });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}

/** Lets a request through when it has a valid token, and sets `req.userId`. */
const requireUser = ({ jwtSecret }) => (req, res, next) => {
  const [scheme, token] = (req.get("authorization") || "").split(" ");
  if (scheme !== "Bearer" || !token) return res.status(401).json({ error: "Log in first" });
  try {
    req.userId = jwt.verify(token, jwtSecret, { algorithms: ["HS256"] }).sub;
    return next();
  } catch (error) {
    const expired = error instanceof jwt.TokenExpiredError;
    return res.status(401).json({ error: expired ? "The token has expired" : "The token is not valid" });
  }
};

module.exports = { authRoutes, requireUser };
