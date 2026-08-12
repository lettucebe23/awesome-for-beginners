# Inventory Dashboard

A dashboard for harvest bin inventory, built on top of Hectre's `GET /v1/bins`
API. It shows a filterable table of bins (location, variety, harvest, and
personnel details pulled live from Hectre) and lets you track which zone of
your facility each bin is currently in.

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
├── server/   Express API that proxies GET /v1/bins (keeping your Hectre
│             credentials server-side) and tracks local zone assignments.
└── client/   React (Vite) single-page app that renders the dashboard.
```

- The client never talks to Hectre directly — it only calls the local
  Express server, which holds the Basic Auth credentials.
- `server/data/zones.json` is a small JSON file acting as the local
  "database" for zone assignments and move history. It's gitignored.

## Prerequisites

- Node.js 18+
- A Hectre `clientId` and `apiKey` (Basic Auth credentials) for the
  `/v1/bins` API — **optional**, see Demo mode below

## Demo mode

If `HECTRE_CLIENT_ID` / `HECTRE_API_KEY` aren't set in `server/.env`, the
server automatically serves a small set of realistic sample bins
(`server/src/mockData.js`) instead of calling the real Hectre API. This
lets you try the full dashboard — filters, pagination, zone moves, the
activity feed — with no credentials at all. The UI shows a "Demo mode"
banner whenever this is active. Add real credentials to `.env` to switch
to live data; no code changes needed.

## Setup

### 1. Backend

```bash
cd inventory-dashboard/server
npm install
cp .env.example .env
# edit .env and fill in HECTRE_CLIENT_ID / HECTRE_API_KEY
npm start
```

The server listens on `http://localhost:4000` by default (`PORT` in `.env`).
Set `HECTRE_ENV=development` to hit `external-dev.api.hectre.com`, or
`HECTRE_ENV=production` for `external.api.hectre.com`.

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

| Method | Path                       | Description                                                         |
| ------ | --------------------------- | -------------------------------------------------------------------- |
| GET    | `/api/bins`                 | Proxies Hectre's `GET /v1/bins`, forwarding supported query params, and adds `inventoryZone` to each bin. |
| GET    | `/api/zones`                 | List of available local zones.                                       |
| GET    | `/api/zones/summary`        | Count of bins currently in each zone.                                |
| GET    | `/api/zones/moves/recent`   | Recent zone-move activity log.                                       |
| POST   | `/api/bins/:binId/zone`     | Record a bin's move to a new zone. Body: `{ "zone": "...", "movedBy": "..." }` (optional `movedBy`). |

Supported filter query params on `/api/bins` mirror the Hectre spec:
`binId`, `binTicketId`, `effectiveDate`, `createdAt`, `createdAt[gte]`,
`createdAt[lte]`, `isDeleted`, `orchardId`, `orchardName`, `blockId`,
`blockName`, `lotId`, `lotName`, `varietyId`, `varietyName`, `pickNumber`,
`binMode`, `supervisorId`, `supervisorName`, `pickerId`, `pickerName`,
`cursor`, `limit`. If no date filters are given, Hectre defaults to the
last 31 days, and any `createdAt` range is capped at 31 days.

## Dashboard features

- Filterable table of bins (orchard, block, variety, harvest date range,
  supervisor, picker), backed by Hectre's cursor-based pagination via a
  "Load more" button.
- Local zone tracking: a "Move" button per bin opens a dialog to assign it
  to a zone (Receiving, Sorting, Cold Storage A/B, Packing, Shipped by
  default — edit `DEFAULT_ZONES` in `server/src/zoneStore.js` to change
  them).
- Zone summary cards showing how many bins are currently in each zone.
- Recent activity feed of zone moves.
