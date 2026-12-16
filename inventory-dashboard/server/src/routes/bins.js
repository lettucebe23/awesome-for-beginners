import { Router } from "express";
import { getBinZones, moveBinToZone } from "../zoneStore.js";

function zoneKeyFor(growerId, binId) {
  return `${growerId}:${binId}`;
}

function extractCursor(nextUrl) {
  if (!nextUrl) return null;
  try {
    return new URL(nextUrl, "http://internal").searchParams.get("cursor");
  } catch {
    return null;
  }
}

export function createBinsRouter(growers) {
  const router = Router();

  // GET /api/bins fans out the same filters to every configured grower in
  // parallel, tags each bin with which grower it came from, and merges the
  // results into one list. Hectre's cursor pagination is per-grower, so the
  // client sends back a { [growerId]: cursor|null } map (as a JSON query
  // param) to page each grower independently. A grower whose last response
  // had no more pages shows up with `null` here - the client passes that
  // back as-is, and we skip querying that grower rather than restarting it
  // from the beginning (which would re-fetch and duplicate bins already
  // shown). A grower id missing from the map entirely means "not fetched
  // yet", so it starts from the beginning, same as a brand new request.
  //
  // `limit` bounds how many bins we ask EACH grower for, not the combined
  // total - so a response can contain up to (limit * number of growers)
  // bins. We never fetch-then-drop bins to hit an exact combined count,
  // since that would silently skip bins on the next page.
  router.get("/", async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 50, 1000);
    let cursors = {};
    if (req.query.cursors) {
      try {
        cursors = JSON.parse(req.query.cursors);
      } catch {
        return res.status(400).json({ message: "Invalid cursors parameter" });
      }
    }

    const growersToQuery = growers.filter(
      (g) => !(g.id in cursors) || cursors[g.id] !== null
    );
    const exhaustedGrowerIds = growers
      .filter((g) => g.id in cursors && cursors[g.id] === null)
      .map((g) => g.id);

    const settled = await Promise.allSettled(
      growersToQuery.map(async (grower) => {
        const query = { ...req.query, limit };
        delete query.cursors;
        if (cursors[grower.id]) query.cursor = cursors[grower.id];
        else delete query.cursor;

        const response = await grower.client.listBins(query);
        return { grower, response };
      })
    );

    const errors = [];
    const allBins = [];
    const nextCursors = Object.fromEntries(
      exhaustedGrowerIds.map((id) => [id, null])
    );

    for (const result of settled) {
      if (result.status === "rejected") {
        errors.push(result.reason?.message || "Unknown error");
        continue;
      }
      const { grower, response } = result.value;
      const bins = response?.data?.result || [];
      for (const bin of bins) {
        allBins.push({
          ...bin,
          growerId: grower.id,
          growerName: grower.name,
        });
      }
      nextCursors[grower.id] = extractCursor(response?.pagination?.next);
    }

    allBins.sort((a, b) =>
      (b.harvest?.effectiveDate || "").localeCompare(
        a.harvest?.effectiveDate || ""
      )
    );

    const zoneKeys = allBins.map((bin) => zoneKeyFor(bin.growerId, bin.binId));
    const zonesByKey = await getBinZones(zoneKeys);

    const enriched = allBins.map((bin) => {
      const key = zoneKeyFor(bin.growerId, bin.binId);
      return {
        ...bin,
        inventoryZone: zonesByKey[key]?.zone || "Unassigned",
        inventoryZoneUpdatedAt: zonesByKey[key]?.updatedAt || null,
      };
    });

    if (errors.length && allBins.length === 0 && growersToQuery.length > 0) {
      return res.status(502).json({ message: errors.join("; ") });
    }

    res.json({
      message:
        errors.length > 0
          ? `Fetched bins, but ${errors.length} grower(s) returned an error`
          : "Successfully fetched bins",
      data: {
        result: enriched,
        count: enriched.length,
        limit,
      },
      pagination: {
        hasMore: Object.values(nextCursors).some((c) => c !== null),
        nextCursors,
      },
      errors,
    });
  });

  router.post("/:growerId/:binId/zone", async (req, res) => {
    const { growerId, binId } = req.params;
    const { zone, movedBy } = req.body || {};

    if (!zone) {
      return res.status(400).json({ message: '"zone" is required' });
    }

    const grower = growers.find((g) => g.id === growerId);
    if (!grower) {
      return res.status(404).json({ message: `Unknown grower "${growerId}"` });
    }

    try {
      const record = await moveBinToZone(
        zoneKeyFor(growerId, binId),
        zone,
        movedBy,
        { growerId, growerName: grower.name, binId }
      );
      res.json({ growerId, binId, ...record });
    } catch (err) {
      res.status(err.status || 500).json({ message: err.message });
    }
  });

  return router;
}
