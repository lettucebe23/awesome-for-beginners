import { readFile } from "node:fs/promises";
import path from "node:path";
import { HectreClient } from "./hectreClient.js";

const GROWERS_FILE = path.join(import.meta.dirname, "..", "growers.json");

// Each grower gives you their own Hectre clientId/apiKey over time. List
// them in growers.json (gitignored - see growers.example.json) as you get
// them; no code changes or redeploy needed, just a server restart.
//
// If growers.json doesn't exist yet, we fall back to a single grower
// built from the old single-credential env vars (and demo mode, if those
// are unset), so existing single-grower setups keep working unchanged.
async function loadGrowerConfigs() {
  try {
    const raw = await readFile(GROWERS_FILE, "utf-8");
    const configs = JSON.parse(raw);
    if (!Array.isArray(configs) || configs.length === 0) {
      throw new Error("growers.json must contain a non-empty array");
    }
    return configs;
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
    return [
      {
        id: "default",
        name: process.env.HECTRE_GROWER_NAME || "Default",
        clientId: process.env.HECTRE_CLIENT_ID,
        apiKey: process.env.HECTRE_API_KEY,
        env: process.env.HECTRE_ENV || "development",
      },
    ];
  }
}

export async function loadGrowers() {
  const configs = await loadGrowerConfigs();
  const seenIds = new Set();

  return configs.map((config) => {
    if (!config.id || !config.name) {
      throw new Error(
        `Every entry in growers.json needs an "id" and a "name" (got ${JSON.stringify(config)})`
      );
    }
    if (seenIds.has(config.id)) {
      throw new Error(`Duplicate grower id "${config.id}" in growers.json`);
    }
    seenIds.add(config.id);

    return {
      id: config.id,
      name: config.name,
      client: new HectreClient({
        clientId: config.clientId,
        apiKey: config.apiKey,
        env: config.env || "development",
        growerName: config.name,
      }),
    };
  });
}
