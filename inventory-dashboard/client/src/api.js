async function request(path, options) {
  const res = await fetch(path, options);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.message || `Request to ${path} failed (${res.status})`);
  }
  return body;
}

export function fetchHealth() {
  return request("/api/health");
}

export function fetchGrowers() {
  return request("/api/growers");
}

export function fetchBins(filters, cursors) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  if (cursors && Object.keys(cursors).length > 0) {
    params.set("cursors", JSON.stringify(cursors));
  }
  return request(`/api/bins?${params.toString()}`);
}

export function fetchZones() {
  return request("/api/zones");
}

export function fetchZoneSummary() {
  return request("/api/zones/summary");
}

export function fetchRecentMoves() {
  return request("/api/zones/moves/recent?limit=15");
}

export function moveBinToZone(growerId, binId, zone, movedBy) {
  return request(
    `/api/bins/${encodeURIComponent(growerId)}/${encodeURIComponent(binId)}/zone`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ zone, movedBy }),
    }
  );
}
