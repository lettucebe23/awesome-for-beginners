# Inventory Dashboard

A dashboard for harvest bin inventory, built on top of Hectre's `GET /v1/bins`
API. It combines bins from one or more growers (each with their own Hectre
credentials) into a single filterable table, and lets you track which zone
of your facility each bin is currently in.

## Multiple growers, added over time

Each grower has their own Hectre `clientId`/`apiKey`. Since you'll be
onboarding growers one at a time as they hand you keys, growers are listed
in `server/growers.json` (gitignored, since it holds credentials) rather
than a single pair of env vars:

```json
[
  {
    "id": "north-valley",
    "name": "North Valley Orchard",
    "clientId": "their-client-id",
    "apiKey": "their-api-key",
    "env": "development"
  }
]
```

Copy `server/growers.example.json` to `server/growers.json` and add an
entry per grower as they give you keys — no code changes needed, just a
server restart. `id` must be unique and is used internally (e.g. in zone
URLs); `name` is what's shown in the UI; `env` is `"development"` or
`"production"` (which Hectre host to call).

The dashboard fetches every configured grower's bins in parallel and shows
them together in one table, tagged with a **Grower** column, with a filter
to narrow to one grower at a time. Zone tracking is scoped per
grower+bin, so two growers can both have a bin ticket "BT-1000" without
colliding.

If `growers.json` doesn't exist yet, the server falls back to a single
grower built from `HECTRE_CLIENT_ID`/`HECTRE_API_KEY`/`HECTRE_GROWER_NAME`
in `server/.env` (or demo mode, if those are unset) — so you can start
with one grower and add `growers.json` once you have more.

## Important: zone moves are tracked locally, not in Hectre

The Hectre API referenced here only exposes a **read-only** `GET /v1/bins`
endpoint — there's no documented endpoint for updating a bin's location.
So "moving a bin to a zone" (e.g. Receiving → Cold Storage A → Shipped) is
a **local simulation**: the backend stores zone assignments and move history
in `server/data/zones.json` and layers that on top of the live bin data it
fetches from Hectre. If Hectre later exposes a write endpoint for bin
location, `server/src/zoneStore.js` and `server/src/routes/bins.js` are the
places to wire it up for real.

## Architecture

```
inventory-dashboard/
├── server/   Express API that fans out GET /v1/bins to every configured
│             grower (keeping their Hectre credentials server-side),
│             merges the results, and tracks local zone assignments.
└── client/   React (Vite) single-page app that renders the dashboard.
```

- The client never talks to Hectre directly — it only calls the local
  Express server, which holds every grower's Basic Auth credentials.
- `server/growers.json` lists each grower's credentials. Gitignored.
- `server/data/zones.json` is a small JSON file acting as the local
  "database" for zone assignments and move history, keyed by
  `<growerId>:<binId>`. Gitignored.

## Prerequisites

- Node.js 18+
- Each grower's Hectre `clientId` and `apiKey` (Basic Auth credentials) for
  the `/v1/bins` API — **optional**, see Demo mode below

## Demo mode

Any grower without `clientId`/`apiKey` set (in `growers.json` or, for the
single-grower fallback, `server/.env`) automatically serves a small set of
realistic sample bins (`server/src/mockData.js`) instead of calling the
real Hectre API — scoped to that grower's own name, so multiple demo
growers don't show identical or mismatched data. This lets you try the
full dashboard — filters, pagination, zone moves, the activity feed, the
combined multi-grower view — with no credentials at all. The UI shows a
"Demo mode" banner whenever *every* configured grower lacks credentials.
Add real credentials for a grower and restart the server to switch that
grower to live data; no code changes needed.

## Setup

### 1. Backend

```bash
cd inventory-dashboard/server
npm install
cp growers.example.json growers.json
# edit growers.json and add each grower's id/name/clientId/apiKey as you get them
npm start
```

The server listens on `http://localhost:4000` by default (`PORT` in
`server/.env`, optional). Each grower's `env` field selects which Hectre
host to call (`development` → `external-dev.api.hectre.com`, `production`
→ `external.api.hectre.com`).

### 2. Frontend

In a separate terminal:

```bash
cd inventory-dashboard/client
npm install
npm run dev
```

Open the URL Vite prints (typically `http://localhost:5173`). The dev
server proxies `/api/*` requests to the backend on port 4000, so both
must be running.

### Production build

```bash
cd inventory-dashboard/client
npm run build
```

This outputs static files to `client/dist/`, which can be served by any
static file host (or by adding `express.static` to the backend).

## API endpoints (local server)

| Method | Path                                | Description                                                         |
| ------ | ------------------------------------ | -------------------------------------------------------------------- |
| GET    | `/api/growers`                      | List of configured growers (id, name, demoMode).                     |
| GET    | `/api/bins`                         | Fans out to every grower's `GET /v1/bins`, merges + sorts results, adds `growerId`/`growerName`/`inventoryZone` to each bin. |
| GET    | `/api/zones`                         | List of available local zones.                                       |
| GET    | `/api/zones/summary`                | Count of bins currently in each zone (across all growers).           |
| GET    | `/api/zones/moves/recent`           | Recent zone-move activity log.                                       |
| POST   | `/api/bins/:growerId/:binId/zone`   | Record a bin's move to a new zone. Body: `{ "zone": "...", "movedBy": "..." }` (optional `movedBy`). |

Supported filter query params on `/api/bins` mirror the Hectre spec and are
sent to every grower: `binId`, `binTicketId`, `effectiveDate`, `createdAt`,
`createdAt[gte]`, `createdAt[lte]`, `isDeleted`, `orchardId`, `orchardName`,
`blockId`, `blockName`, `lotId`, `lotName`, `varietyId`, `varietyName`,
`pickNumber`, `binMode`, `supervisorId`, `supervisorName`, `pickerId`,
`pickerName`, `limit`. If no date filters are given, Hectre defaults to
the last 31 days, and any `createdAt` range is capped at 31 days.

Pagination works a little differently from plain Hectre, since each grower
paginates independently: `limit` bounds how many bins are requested **per
grower** (so a response can hold up to `limit × number of growers` bins),
and instead of a single `cursor`, the client tracks a `{ growerId: cursor
}` map (sent back as a `cursors` JSON query param) so "Load more" pages
each grower forward independently without re-fetching or skipping bins.

## Dashboard features

- Combined, filterable table of bins across all configured growers
  (grower, orchard, block, variety, harvest date range, supervisor,
  picker), with cursor-based "Load more" pagination per grower.
- Grower filter to narrow the table to one grower at a time.
- Local zone tracking: a "Move" button per bin opens a dialog to assign it
  to a zone (Receiving, Sorting, Cold Storage A/B, Packing, Shipped by
  default — edit `DEFAULT_ZONES` in `server/src/zoneStore.js` to change
  them).
- Zone summary cards showing how many bins are currently in each zone.
- Recent activity feed of zone moves, with grower context.
