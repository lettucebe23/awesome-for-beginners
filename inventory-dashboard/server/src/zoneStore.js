import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

// Local, dashboard-only concept: physical/logical zones a bin can sit in
// once it's off the picking crew (Hectre's API has no concept of this and
// no endpoint to write it back, so moves are tracked here only).
export const DEFAULT_ZONES = [
  "Receiving",
  "Sorting",
  "Cold Storage A",
  "Cold Storage B",
  "Packing",
  "Shipped",
];

const DATA_DIR = path.join(import.meta.dirname, "..", "data");
const STATE_FILE = path.join(DATA_DIR, "zones.json");

function emptyState() {
  return {
    zones: [...DEFAULT_ZONES],
    // binId -> { zone, updatedAt, movedBy }
    binZones: {},
    // append-only log of moves, most recent last
    moves: [],
  };
}

async function load() {
  try {
    const raw = await readFile(STATE_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === "ENOENT") return emptyState();
    throw err;
  }
}

async function save(state) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(STATE_FILE, JSON.stringify(state, null, 2), "utf-8");
}

// Simple in-process queue so concurrent requests don't clobber each other's writes.
let queue = Promise.resolve();
function synchronized(fn) {
  const result = queue.then(fn, fn);
  queue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

export async function listZones() {
  const state = await load();
  return state.zones;
}

export async function getBinZone(zoneKey) {
  const state = await load();
  return state.binZones[zoneKey] || null;
}

export async function getBinZones(zoneKeys) {
  const state = await load();
  const result = {};
  for (const key of zoneKeys) {
    result[key] = state.binZones[key] || null;
  }
  return result;
}

export async function moveBinToZone(zoneKey, zone, movedBy, meta = {}) {
  return synchronized(async () => {
    const state = await load();
    if (!state.zones.includes(zone)) {
      const error = new Error(
        `Unknown zone "${zone}". Valid zones: ${state.zones.join(", ")}`
      );
      error.status = 400;
      throw error;
    }

    const previous = state.binZones[zoneKey] || null;
    const record = {
      zone,
      updatedAt: new Date().toISOString(),
      movedBy: movedBy || null,
      ...meta,
    };
    state.binZones[zoneKey] = record;
    state.moves.push({
      zoneKey,
      fromZone: previous?.zone || null,
      toZone: zone,
      movedBy: record.movedBy,
      movedAt: record.updatedAt,
      ...meta,
    });
    // Keep the log bounded.
    if (state.moves.length > 500) {
      state.moves = state.moves.slice(-500);
    }

    await save(state);
    return record;
  });
}

export async function getZoneSummary() {
  const state = await load();
  const counts = Object.fromEntries(state.zones.map((z) => [z, 0]));
  for (const record of Object.values(state.binZones)) {
    if (record?.zone in counts) counts[record.zone] += 1;
  }
  return counts;
}

export async function getRecentMoves(limit = 25) {
  const state = await load();
  return state.moves.slice(-limit).reverse();
}
