# MOUAU Campus Map — Admin API

A small Express backend using MongoDB as its primary database for the campus
directory, admin-managed places, and Firebase Cloud Messaging tokens, with
Firebase-authenticated campus assistant requests.

- Anyone can **read** the places list — no key needed.
- Only someone with the **API key** can **add / edit / delete** a place.
- Assistant and push-token routes require a verified Firebase ID token.
- Sending a push notification requires the **API key** and Firebase Admin credentials.

## Run it locally

```powershell
npm install
$env:MONGODB_URI = 'mongodb+srv://<user>:<password>@<cluster>/<database>'
$env:MONGODB_DB = 'mouau_campus_map'
$env:ADMIN_API_KEY = 'choose-a-long-random-secret'
npm start
```

It starts on `http://localhost:3000`.
Get the connection string from MongoDB Atlas and keep it in the backend
environment only. Do not put it in the frontend or commit it to source control.

## Endpoints

| Method | Path              | Auth         | What it does                          |
|--------|-------------------|--------------|----------------------------------------|
| GET    | `/health`         | none         | Health check                           |
| GET    | `/ready`          | none         | Check MongoDB connectivity             |
| GET    | `/api/places`     | none         | List the MongoDB campus directory      |
| POST   | `/api/places`     | `x-api-key`  | Add a place                            |
| PUT    | `/api/places/:id` | `x-api-key`  | Edit a place                           |
| DELETE | `/api/places/:id` | `x-api-key`  | Remove a place                         |
| POST   | `/api/assistant`  | Firebase ID token | Get a campus-only AI response |
| POST   | `/api/push/tokens` | Firebase ID token | Register this user's web or Android FCM token |
| DELETE | `/api/push/tokens` | Firebase ID token | Remove this user's FCM token |
| POST   | `/api/push/send` | `x-api-key` | Send a notification to one FCM token |

### MongoDB

MongoDB is the backend's primary database. Configure:

- `MONGODB_URI`: MongoDB Atlas connection URI (required).
- `MONGODB_DB`: database name (optional; defaults to `mouau_campus_map`).

The backend creates and uses the `places` and `push_tokens` collections. Seed
the bundled campus directory into MongoDB once before connecting the app:

```powershell
npm run seed:places
```

Run this command from `backend` after configuring `MONGODB_URI`. It inserts
missing directory entries without overwriting existing records, so admin
edits are preserved on reruns. Place updates are written directly to MongoDB,
and push tokens are scoped to the verified Firebase UID. `/ready` returns
`503` until the database is configured and reachable. The app uses its
bundled directory only as an offline fallback; a successful API response is
the online source of truth.

### Firebase, assistant, and notifications

Set the following environment variables on the backend host:

- `FIREBASE_SERVICE_ACCOUNT_JSON`: the Firebase service-account JSON encoded as one environment-variable value. Keep it private and never commit it. Alternatively, configure Google Application Default Credentials.
- `FIREBASE_PROJECT_ID`: optional when it can be inferred from the service account or cloud environment.
- `AI_API_URL`: complete HTTPS URL to an OpenAI-compatible chat-completions endpoint.
- `AI_API_KEY`: provider key, kept on the backend only.
- `AI_MODEL`: model identifier accepted by that provider.

`POST /api/assistant` accepts `{ "message": "...", "history": [], "places": [] }`
and returns `{ "answer": "..." }`. `message` is limited to 1000 characters;
history and the directory context are bounded and validated. Without AI
provider settings, the route returns `503` with a clear configuration error.
The assistant is instructed to answer only MOUAU campus and app questions and
to avoid inventing unverified place details.

An authenticated app registers its FCM token using `/api/push/tokens`.
Administrators can send a notification to one registered device token:

```json
{ "token": "FCM_DEVICE_TOKEN", "title": "Campus update", "body": "A message for this device." }
```

Send that JSON to `/api/push/send` with `x-api-key`. This endpoint is
administrator-only and does not provide a broadcast-to-everyone operation.
Registered tokens are stored in MongoDB's `push_tokens` collection.

The web app's Firebase configuration and public VAPID key belong in
`frontend/dist/index.html`; neither is a server credential. Android requires
the Firebase app's `google-services.json` at
`frontend/android/app/google-services.json`. The Android file is git-ignored.
See `frontend/FIREBASE-SETUP.md` for the full setup sequence.

A place looks like:

```json
{
  "name": "Senate Building",
  "category": "Campus",
  "icon": "S",
  "point": [5.4809, 7.5458],
  "info": "Optional short description",
  "alias": "optional alt name",
  "source": "optional link"
}
```

`point` is `[latitude, longitude]`. Get it by long-pressing the spot in
Google Maps and copying the two numbers it shows.

### Example: add a place

```
curl -X POST https://your-backend-url/api/places \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_ADMIN_API_KEY" \
  -d '{"name":"Senate Building","category":"Campus","icon":"S","point":[5.4809,7.5458]}'
```

### Example: edit a place

```
curl -X PUT https://your-backend-url/api/places/<id> \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_ADMIN_API_KEY" \
  -d '{"info":"Updated description"}'
```

### Example: delete a place

```
curl -X DELETE https://your-backend-url/api/places/<id> \
  -H "x-api-key: YOUR_ADMIN_API_KEY"
```

## Deploying it for free (Render.com example)

1. Push this `mouaumap-backend` folder to its own GitHub repo (or a
   subfolder of your existing one).
2. On [render.com](https://render.com) → New → Web Service → connect the
   repo.
3. Build command: `npm install`. Start command: `npm start`.
4. Under Environment, add `MONGODB_URI`, `MONGODB_DB`, and `ADMIN_API_KEY`.
   Keep the database URI and admin key private.
   (Generate one with `openssl rand -hex 32` or any password generator.)
5. Deploy. Render gives you a URL like `https://mouau-campus-map-api.onrender.com`.

Railway, Fly.io, and other hosts work the same way: set all required
environment variables on the backend, never commit credentials to the repo.

## Connecting the front end

In `dist/index.html`, set:

```html
<script>window.MOUAU_API_BASE = 'https://your-backend-url';</script>
```

Before connecting the front end, seed the MongoDB directory with
`npm run seed:places` from `backend`. The map loads the MongoDB directory on
startup; when the backend is unset, unavailable, or returns an error, it uses
the bundled directory as an offline fallback.

The API key never goes in the front end — only people adding/editing
places (you, or whoever you trust) need it, typically by running the
`curl` commands above or a small admin tool.
