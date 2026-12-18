# nightwatch-legacy-api

A small REST API for notes, **deliberately pinned to old package versions**. It is a demo target for [reqflow-nightwatch](https://github.com/Sraman01-code/reqflow-nightwatch), an overnight crew of agents that updates npm packages.

> Do not deploy this. Several pinned versions have known vulnerabilities, on purpose.

## Run it

Needs Node.js 22.

```sh
npm install
npm test
JWT_SECRET=$(openssl rand -hex 32) npm start
```

| Variable | Meaning |
|---|---|
| `JWT_SECRET` | Signs the login tokens. Required |
| `PORT` | Default: 3000 |
| `DATA_FILE` | The JSON file with all data. Default: `data/notes.json` |
| `ALLOWED_ORIGIN` | The one origin that may call the API from a browser. Default: none |

## Routes

| Route | What it does |
|---|---|
| `GET /health` | Says whether the API is up |
| `POST /auth/register`, `POST /auth/login` | Take `username` and `password`. Login returns a token for the `Authorization: Bearer` header |
| `GET /notes` | Lists your notes. Query: `tag`, `search`, `since`, `sort`, `order`, `page`, `limit` |
| `GET /notes/tags` | Your tags, with how often each is used |
| `POST /notes`, `GET /notes/:id`, `PATCH /notes/:id`, `DELETE /notes/:id` | Create, read, change and delete a note |

## The old packages

As of 18 December 2026. The last column is what happened when Nightwatch tried each update against this test suite.

| Package | Pinned | Update | Kind | Flagged by `npm audit` | Tests |
|---|---|---|---|---|---|
| cors | 2.8.5 | 2.8.6 | patch | no | pass |
| dayjs | 1.11.0 | 1.11.23 | patch | no | pass |
| express | 4.17.1 | 4.22.3 | minor | high | pass |
| joi | 17.6.0 | 17.13.9 | minor | high | pass |
| lodash | 4.17.20 | 4.18.1 | minor | high | pass |
| morgan | 1.10.0 | 1.12.1 | minor | moderate | pass |
| jsonwebtoken | 8.5.1 | 9.0.3 | major | high | pass |
| uuid | 8.3.2 | 14.0.3 | major | moderate | pass |
| helmet | 4.6.0 | 9.0.0 | major | no | pass |
| lowdb | 1.0.0 | 8.0.3 | major | no | **fail**: the `FileSync` adapter it uses is gone |

## License

MIT
