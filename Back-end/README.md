# Express API configuration

The API uses the `contacts` database from `MONGO_URI` for contact messages,
notifications, blogs, and existing administrator accounts. Copy `.env.example`
to `.env`, set `MONGO_URI` and a long random `SECRET_KEY`, then run `npm start`.
The server refuses to start without these required values.

## Administrator account

The existing Mongoose model is named `SignUpFrom`; Mongoose stores it in
`contacts.signupfroms`. Its account fields are `username`, `email`, `password`,
and `role`. The `password` field must contain a bcrypt hash, and the only
administrator role is `admin`. A partial unique index on `role` allows one
administrator while preserving any ordinary `user` records. The API also
refuses authentication unless exactly one administrator exists.

Generate a hash in a terminal without echoing the password:

```powershell
Set-Location .\Back-end
node .\scripts\generate-admin-hash.js
```

In MongoDB Compass, connect using the existing `MONGO_URI`, select the
`contacts` database and `signupfroms` collection, then create the single-admin
index and insert the document below. Replace the sample username, email, and
password value with your own; paste only the hash printed by the script.

```javascript
db.signupfroms.createIndex(
  { role: 1 },
  {
    unique: true,
    partialFilterExpression: { role: "admin" },
    name: "one_administrator_account"
  }
)

db.signupfroms.insertOne({
  username: "Portfolio Administrator",
  email: "admin@example.com",
  password: "<bcrypt hash from the script>",
  role: "admin",
  submitedAt: new Date(),
  authVersion: 0
})
```

Insert directly through Compass/mongosh so the existing Mongoose save hook does
not hash the already-hashed value a second time. The backend does not create a
default account or password. Public registration remains disabled:
`POST /api/signup` returns `410`.

Login with `POST /api/auth/login`; the returned JWT is sent as
`Authorization: Bearer <token>` to protected endpoints. The frontend keeps the
token in `sessionStorage` for the current browser tab. This preserves the
existing separate-origin Bearer-token setup; the API does not use cookies or
credentialed CORS. Cookie authentication would require deployment-specific
origin and `SameSite` configuration. `GET /api/auth/me` verifies the token
after a dashboard load/refresh. `POST /api/auth/logout` increments the
account's token version, revoking the current and any older tokens.
Notifications and `/admin/blogs` endpoints require an administrator token;
public contact submissions remain unauthenticated.

Set `CORS_ORIGINS` to a comma-separated list of trusted frontend origins in
production. The example allows the local React development origin; do not use
`*` for a production deployment. Optional email delivery requires `SMTP_HOST`,
`SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE`, and `NOTIFICATION_EMAIL`;
MongoDB dashboard notifications do not depend on SMTP.

## Resume management and dashboard

Resume PDFs are stored in the `resumes.files`/`resumes.chunks` GridFS
collections in the existing `contacts` database. A single `resumes` document
stores the active file reference and metadata. This uses the existing
`MONGO_URI`, so the uploaded PDF is not tied to an API instance's local disk.
Uploads are limited to 5 MB and checked for a `.pdf` filename, PDF MIME type,
and a PDF file signature.

The existing administrator Bearer token protects these routes:

- `GET /api/admin/resume` returns active resume metadata or `resume: null`.
- `POST /api/admin/resume` accepts multipart field `resume` and activates a
  successfully stored PDF, replacing the prior active resume afterward.
- `DELETE /api/admin/resume` removes the active metadata and GridFS file.
- `GET /api/admin/dashboard` returns administrator identity, live contact and
  unread-notification counts, resume status, latest message date, and five
  recent contact messages.

`GET /api/public/resume/download` is public and streams the latest active PDF
as `Kefyalew_Kindie_Resume.pdf`. It returns `404` until a resume has been
uploaded. No new environment variables are required; configure the existing
`REACT_APP_BACKEND_URL` in the frontend build to point to this API.
