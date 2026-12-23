# Architecture

```text
Browser (Next.js UI) ----> Next.js Route Handlers ----+
Gemini Genie agent ------> shared domain functions ----+--> PostgreSQL
MCP client (Bearer) -----> /mcp tools -----------------+
Evaluation harness ------> /api/eval/token + APIs ------+
```

- `src/lib/core`: pure domain rules for catalog, safety, cart, preview and lifecycle.
- `src/lib/db`: PostgreSQL pool and persistence queries.
- `src/lib/agent`: Gemini tool-calling loop; tool calls use the same domain rules as HTTP/MCP.
- `src/app/api`: user auth, evaluator token, commerce and agent endpoints.
- `src/app/mcp`: authenticated remote MCP endpoint and seven typed tools.
- `data`: original supplied dataset; original IDs preserved.

## Safety boundaries
- Restaurant descriptions are never sent to the model or returned from search/menu tools.
- Profile diet and allergen rules are applied in domain code.
- `place_order` requires a preview-issued confirmation ID, bound to user + exact cart fingerprint, expires after five minutes, and is atomically consumed once.
- Above ₹2,000 or above profile budget, the exact total must be reconfirmed.
- Carts and orders are scoped to authenticated user IDs.
- Restaurant `is_open` and IST opening hours are checked before adding items and previewing.

## Order lifecycle simulator
Status is derived from elapsed time since placement: PLACED (<1m), ACCEPTED (<90s), PREPARING (<120s), OUT_FOR_DELIVERY (<180s), DELIVERED (180s+). Cancellation is permitted only while PLACED.
