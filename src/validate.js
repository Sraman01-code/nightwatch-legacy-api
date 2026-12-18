const Joi = require("joi");

const title = Joi.string().trim().min(1).max(120);
const body = Joi.string().allow("").max(10000);
const tags = Joi.array().items(Joi.string().trim().lowercase().min(1).max(30)).max(10);

const schemas = {
  credentials: Joi.object({
    username: Joi.string().alphanum().lowercase().min(3).max(30).required(),
    password: Joi.string().min(10).max(200).required(),
  }),
  newNote: Joi.object({ title: title.required(), body: body.default(""), tags: tags.default([]) }),
  noteChanges: Joi.object({ title, body, tags, done: Joi.boolean() }).min(1),
  noteQuery: Joi.object({
    tag: Joi.string().trim().lowercase(),
    search: Joi.string().trim().max(100),
    since: Joi.date().iso(),
    sort: Joi.string().valid("createdAt", "updatedAt", "title").default("createdAt"),
    order: Joi.string().valid("asc", "desc").default("desc"),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
};

/** Checks one part of the request and puts the cleaned-up values in `req.valid`. */
const validate = (schema, part = "body") => (req, res, next) => {
  const { value, error } = schemas[schema].validate(req[part], { abortEarly: false });
  if (error) {
    return res.status(400).json({ error: "Invalid request", details: error.details.map(({ message }) => message) });
  }
  req.valid = value;
  return next();
};

module.exports = { validate };
