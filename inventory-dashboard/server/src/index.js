import "dotenv/config";
import express from "express";
import cors from "cors";
import { loadGrowers } from "./growerRegistry.js";
import { createBinsRouter } from "./routes/bins.js";
import { zonesRouter } from "./routes/zones.js";

const PORT = process.env.PORT || 4000;

const growers = await loadGrowers();

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) =>
  res.json({
    status: "ok",
    demoMode: growers.every((g) => g.client.demoMode),
  })
);
app.get("/api/growers", (_req, res) =>
  res.json({
    growers: growers.map((g) => ({
      id: g.id,
      name: g.name,
      demoMode: g.client.demoMode,
    })),
  })
);
app.use("/api/bins", createBinsRouter(growers));
app.use("/api/zones", zonesRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Unexpected server error" });
});

app.listen(PORT, () => {
  console.log(
    `Inventory dashboard API listening on http://localhost:${PORT} (${growers.length} grower${growers.length === 1 ? "" : "s"} configured)`
  );
});

