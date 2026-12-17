# Site daily desk

A team app for one building site. The supervisor, the boss and each subcon sign in with a personal link.

- **Supervisor**: daily report (copy or WhatsApp), progress, delay log, defects, drawing register, hardware orders, setup, and who can sign in.
- **Subcon**: their own headcount, batch photo upload, marking their defects fixed with an "after" photo, hardware requests, and the latest drawings.
- **Boss**: can read everything and change nothing.

It runs on Cloudflare's free tier: Pages for the site and API, D1 for the data, and R2 for the photos and drawings.

## Folder

```
public/index.html          the app (one page)
functions/api/[[path]].js  the API: sign-in, roles, records, files
schema.sql                 database tables
wrangler.toml              Cloudflare settings
```

## Run it on your Mac

```bash
npm install
echo "SETUP_KEY=local-test-key" > .dev.vars
npm run db:local
npm run dev
```

Open http://localhost:8788 and create the supervisor account with the key `local-test-key`.

## Put it online (one time)

1. Make a free Cloudflare account and sign in from the terminal:
   ```bash
   npx wrangler login
   ```
2. Create the database. Copy the `database_id` it prints into `wrangler.toml`:
   ```bash
   npx wrangler d1 create site-desk
   ```
3. Create the tables:
   ```bash
   npm run db:remote
   ```
4. Create the photo bucket. R2 asks you to turn it on once in the Cloudflare dashboard, and may ask for a card even on the free tier:
   ```bash
   npx wrangler r2 bucket create site-desk-files
   ```
5. Deploy:
   ```bash
   npm run deploy
   ```
   The first time, it asks for a project name. Use `site-desk`. You get `https://site-desk.pages.dev`.
6. Set the setup key: a long random password you keep to yourself. It is used once, to create the first supervisor:
   ```bash
   npx wrangler pages secret put SETUP_KEY
   npm run deploy
   ```
7. Open the site, create your supervisor account, and add people in **Setup → Who can sign in**. Send each person their link on WhatsApp.

## Your own subdomain (e.g. site.mozacejaya.com)

In the Cloudflare dashboard: **Workers & Pages → site-desk → Custom domains → Set up a custom domain** and enter `site.mozacejaya.com`.

- If your domain's DNS is already on Cloudflare, it adds the record for you.
- If not, add this record at your domain registrar's DNS page:
  `CNAME  site  →  site-desk.pages.dev`

Your main website on GitHub Pages (`mozacejaya.com`) keeps working; only the `site.` subdomain points to Cloudflare.

## Updating later

Change the files, then run `npm run deploy`. Data and photos stay.

## Notes

- A sign-in link works like a key. If a phone is lost or a subcon leaves, press **New link** or **Remove** in Setup.
- Photos are shrunk to 1600 px on the phone before upload (about 200 to 400 KB each).
- Only the supervisor can upload PDF drawings. Subcons can upload photos only.
