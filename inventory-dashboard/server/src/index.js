import "dotenv/config";
import express from "express";
import cors from "cors";
import { HectreClient } from "./hectreClient.js";
import { createBinsRouter } from "./routes/bins.js";
import { zonesRouter } from "./routes/zones.js";

const PORT = process.env.PORT || 4000;

const hectreClient = new HectreClient({
  clientId: process.env.HECTRE_CLIENT_ID,
  apiKey: process.env.HECTRE_API_KEY,
  env: process.env.HECTRE_ENV || "development",
});

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", demoMode: hectreClient.demoMode })
);
app.use("/api/bins", createBinsRouter(hectreClient));
app.use("/api/zones", zonesRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Unexpected server error" });
});

app.listen(PORT, () => {
  console.log(`Inventory dashboard API listening on http://localhost:${PORT}`);
});
