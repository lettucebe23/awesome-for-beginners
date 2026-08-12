import { Router } from "express";
import { getBinZones, moveBinToZone } from "../zoneStore.js";

export function createBinsRouter(hectreClient) {
  const router = Router();

  router.get("/", async (req, res) => {
    try {
      const hectreResponse = await hectreClient.listBins(req.query);
      const bins = hectreResponse?.data?.result || [];
      const zonesByBinId = await getBinZones(bins.map((b) => b.binId));

      const enriched = bins.map((bin) => ({
        ...bin,
        inventoryZone: zonesByBinId[bin.binId]?.zone || "Unassigned",
        inventoryZoneUpdatedAt: zonesByBinId[bin.binId]?.updatedAt || null,
      }));

      res.json({
        ...hectreResponse,
        data: {
          ...hectreResponse.data,
          result: enriched,
        },
      });
    } catch (err) {
      res
        .status(err.status || 502)
        .json({ message: err.message, details: err.body || null });
    }
  });

  router.post("/:binId/zone", async (req, res) => {
    const { binId } = req.params;
    const { zone, movedBy } = req.body || {};

    if (!zone) {
      return res.status(400).json({ message: '"zone" is required' });
    }

    try {
      const record = await moveBinToZone(binId, zone, movedBy);
      res.json({ binId, ...record });
    } catch (err) {
      res.status(err.status || 500).json({ message: err.message });
    }
  });

  return router;
}
