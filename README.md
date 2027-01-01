# Portfolio Studio

Next.js App Router, TypeScript, shadcn/ui and Tailwind. `/` shows portfolio sections and the published project directory. `/blog` and `/blog/[id]` show published posts only. `/dashboard` is the owner workspace. Motion is confined to public pages.

## Run and verify

- Node 24: `npm ci`, `npm run build`. For a standard environment use `npm start -- -H 127.0.0.1 -p 3017` or `npm run dev -- -p 3017`. Provide the server variables listed in `.env.example` using a private environment or your hosting provider. Never put credentials in the example, source control or `public/`.
- Edit the project-root `.env` (linked to an owner-only file on this machine). `npm run start:local` overrides `DB_URL` to use loopback MongoDB, database `zihad_portfolio`. Standard startup and the legacy import use the configured database.
- `npm test` uses isolated throwaway databases on local MongoDB (port 27017). `npm run typecheck` checks TypeScript. With the server running and Chrome installed, `node smoke.mjs` checks mobile and desktop routes.

## Authentication and media

Google OAuth requires the callback `http://localhost:3017/api/auth/callback/google` locally; use the matching HTTPS origin and callback in production. Set a random `NEXTAUTH_SECRET` and the web client ID and secret. `policy.mjs` limits access to the confirmed, verified Google owner. All mutations check that session on the server.

The dashboard manages posts, projects and media. Save a draft to hide a post or project. Markdown, inline images, cover images, video links and video uploads are supported. Posts can keep an original publish date and time; when set, it is shown on the blog and used for ordering. Images: JPEG, PNG or WebP up to 8 MB. Video: MP4 or WebM up to 25 MB. Hosting request limits may be lower. Cloudinary stores authenticated assets. MongoDB stores metadata and references. A file used by a draft or published item must be detached first. Deleting content leaves its media in the library.

## Contact inbox and Gmail

The contact form writes to MongoDB before attempting email. Open `/dashboard/inbox` as the verified owner to search, read and reply. The public endpoint cannot choose notification recipients. An email reply goes only to the address saved on that message; incoming replies to your emails arrive in Gmail, not in the studio.

Owner notifications include a responsive HTML email and a plain-text alternative. **Open in Inbox** links to the saved message on the `NEXTAUTH_URL` origin. Set this to the deployed site in production; a local preview links to localhost. Gmail’s Reply targets the visitor via `Reply-To`. Replies sent from the studio are plain text and never include the private dashboard link.

Enable the **Gmail API** in the Google Cloud project for the existing sign-in client. If its OAuth app is in Testing, add the owner as a test user. In **Dashboard → Inbox**, choose **Connect Gmail** and grant permission to send mail. Ordinary Google sign-in does not request mailbox access. The app requests `gmail.send`, not Gmail read access. No SMTP password is needed. The server encrypts the offline grant using `NEXTAUTH_SECRET`; keep that secret stable and use the correct `NEXTAUTH_URL` for links. Connect separately for each database and OAuth client. Google can expire testing grants after seven days; reconnect on expiry or secret rotation.

Failed notifications do not discard messages. Open a message to retry a known failure. If delivery is uncertain, check Gmail Sent before sending again. Run `npm run test:inbox` with local MongoDB, Chrome and a freshly built `npm run start:local` instance. It uses an isolated database and intercepts Gmail; it sends no real mail.

## Switch this machine to Atlas

1. Use a dedicated Atlas user with read/write access to `zihad_portfolio` and allow only the required client IP. Save the complete Atlas URI as `DB_URL` in the project-root `.env`. Use the Atlas driver URI verbatim with the password properly URL-encoded. Rotate any credential exposed in chat or logs.
2. Run `npm run atlas:check`. Stop edits on the local site, then run `npm run atlas:copy` once. It checks for conflicts, inserts only missing records in `media`, `posts` and `projects`, and verifies the copies. The existing Cloudinary references are reused. No local records are removed. If a conflict is reported, reconcile it before switching.
3. After verification stop the local server and run `npm run start:atlas`. Check the public feed, images and owner dashboard. This is a one-time cutover, not ongoing replication. Do not alternate between both databases after new writes.

`npm run import:legacy` is only for the original migration to an empty, configured database. It seeds the original project directory and reads the legacy SQLite backup if present. SQLite is not used at runtime. Do not rerun that import against Atlas after copying MongoDB.

`npm run import:linkedin` publishes the 24 LinkedIn posts from `scripts/linkedin-posts.json` as blog posts, uploading their images and video posters from `scripts/linkedin-media/` to Cloudinary and preserving each original publish date and time. It is idempotent: reruns keep existing posts and media.
