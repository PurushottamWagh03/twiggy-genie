# Windows setup — Twiggy Genie

## 1. Install and verify tools
- Install Node.js 22.18 or newer (LTS 22 line) and Git.
- Install PostgreSQL locally or create a database with your current PostgreSQL provider.
- In PowerShell, verify: `node -v`, `npm -v`, `git --version`.

## 2. Configure the project
Open PowerShell in this folder:

```powershell
Copy-Item .env.example .env.local
```

Edit `.env.local` and fill in:
- `DATABASE_URL`: your PostgreSQL connection URI. For managed PostgreSQL, use its SSL connection URI.
- `AUTH_SECRET`: generate with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
- `GEMINI_API_KEY`: create a key in Google AI Studio. Never put this key in client-side code or commit it.
- `GEMINI_MODEL`: keep `gemini-2.5-flash` initially unless your API key has a different supported model.

## 3. Install dependencies and initialize PostgreSQL

```powershell
npm install
```

Set the same database URI in the current PowerShell session, then run the schema and seed:

```powershell
$env:DATABASE_URL = "postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require"
psql $env:DATABASE_URL -f db/schema.sql
npm run seed
```

If your provider does not offer `psql`, open its SQL editor and execute `db/schema.sql`; then run `npm run seed` after `DATABASE_URL` is set in `.env.local`.

## 4. Run locally

```powershell
npm test
npm run dev
```

Open `http://localhost:3000`, create a new account, and test discovery, add-to-cart, Genie, preview, confirmation, and orders.

## 5. Run the 25-intent evaluation
With the app running in one terminal, open another PowerShell terminal in the project directory:

```powershell
$env:APP_URL = "http://localhost:3000"
npm run eval
```

The script creates isolated evaluator profiles, sends the provided natural-language intents to Gemini, and writes `eval-results.json`. Review every failure and every constraint-violation entry; do not present a score as passed unless this run completed successfully.

## 6. Create GitHub repository
The brief requires a public repository created after the brief unlocks. Create an empty **public** repository named `twiggy-genie` on GitHub (do not add a README/license from GitHub if the local folder already has files), then:

```powershell
git init
git add .
git commit -m "Build Twiggy Genie food ordering platform"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/twiggy-genie.git
git push -u origin main
```

Confirm `.env.local` is not staged. Never commit API keys, database passwords, or production tokens.

## 7. Deploy to Vercel
- Import the new GitHub repository in Vercel.
- Add `DATABASE_URL`, `AUTH_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and `APP_URL` to Vercel Environment Variables (Production and Preview as needed).
- Run `db/schema.sql` and `npm run seed` against the production database once.
- Deploy, then test registration, chat, the evaluator token endpoint, and remote MCP tools on the deployed domain.

## 8. MCP Inspector
Generate a per-user token using the documented `/api/eval/token` endpoint. Connect MCP Inspector to `https://YOUR_DOMAIN/mcp` using Streamable HTTP and set `Authorization: Bearer YOUR_TOKEN`. Verify `tools/list`, then call `search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, and `cancel_order`.
