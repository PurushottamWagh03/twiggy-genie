# Twiggy Genie

AI food-ordering web app + authenticated MCP server. Built for the India AI Open Round 2 brief.

## Current implementation
- Next.js + TypeScript responsive web UI (sign up/login, discovery, cart, Genie chat, order history)
- Gemini function-calling agent
- PostgreSQL persistence, seed script and per-user auth
- Commerce APIs: search, menu, cart, preview, place order, track and cancel
- Remote Streamable HTTP MCP endpoint at `/mcp` with seven tools
- Guardrails in code: diet/allergen checks, closed restaurants, single-restaurant cart, preview-bound 5-minute confirmation, one-use confirmation, budget/₹2,000 reconfirmation
- Seed data: 120 restaurants, 3,000 dishes, 40 sample intents

## Requirements
Node 22.18+ (the supplied starter specifies this minimum), PostgreSQL 14+, Gemini API key.

## Local setup
```bash
cp .env.example .env.local
# Edit DATABASE_URL, AUTH_SECRET, GEMINI_API_KEY
npm install
psql "$DATABASE_URL" -f db/schema.sql
npm run seed
npm test
npm run dev
```
Open http://localhost:3000. Create an account; the profile is used by both commerce and Genie.

## Evaluation token
```bash
curl -X POST http://localhost:3000/api/eval/token \
  -H 'content-type: application/json' \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
```
Use returned token as `Authorization: Bearer <token>` for `/mcp`.

## MCP
Endpoint: `POST /mcp` (Streamable HTTP). Required bearer token is per user and expires after 24 hours. Tools: `search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`.

## Deploy to Vercel
1. Push this repository to GitHub.
2. Import the repository in Vercel.
3. Set `DATABASE_URL`, `AUTH_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL` and `APP_URL` in Vercel project settings.
4. Run schema and seed once against the production database.
5. Deploy and test registration, Gemini chat, eval-token generation and MCP Inspector against `https://YOUR_DOMAIN/mcp`.

## Important limitations to close before final submission
- This is the initial working foundation, not a claim that the full hidden-eval suite has passed.
- The provided dataset's `is_open` flag and opening-hours window are both enforced; the data is not mutated by the app.
- ETA uses the brief's straight-line distance × 1.3 and 20 km/h assumption when a profile has coordinates. Without coordinates, prep time is returned as ETA.
- Delivery fee is currently a transparent flat ₹30 in the quote function; replace only if the evaluator brief supplies a different fee rule.
- Review deployment runtime compatibility for MCP Streamable HTTP and run an external MCP client test after deployment.
- `npm run eval` runs at least 25 supplied natural-language intents through the Gemini agent and commerce flow, records task success, tool calls, latency, token usage and guardrail violations in `eval-results.json`. For USD cost estimates, set `GEMINI_INPUT_USD_PER_MILLION` and `GEMINI_OUTPUT_USD_PER_MILLION` to the current rate for the model you selected; otherwise cost is reported as null rather than invented.


## Authentication and onboarding flow
The first screen is sign-in. New users can switch to account creation, which asks only for email and password. Immediately after signup (or after signing in to an account with no saved delivery address), the user completes the separate profile onboarding step: diet, city, delivery address, allergens, and default budget. Profile updates are saved through `PATCH /api/auth/me`.
