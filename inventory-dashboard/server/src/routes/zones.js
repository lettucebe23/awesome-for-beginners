import { Router } from "express";
import { listZones, getZoneSummary, getRecentMoves } from "../zoneStore.js";

export const zonesRouter = Router();

zonesRouter.get("/", async (_req, res) => {
  res.json({ zones: await listZones() });
});

zonesRouter.get("/summary", async (_req, res) => {
  res.json({ summary: await getZoneSummary() });
});

zonesRouter.get("/moves/recent", async (req, res) => {
  const limit = Number(req.query.limit) || 25;
  res.json({ moves: await getRecentMoves(limit) });
});
