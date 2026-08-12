import { useCallback, useEffect, useState } from "react";
import Filters from "./components/Filters.jsx";
import BinTable from "./components/BinTable.jsx";
import ZoneSummary from "./components/ZoneSummary.jsx";
import RecentActivity from "./components/RecentActivity.jsx";
import MoveZoneModal from "./components/MoveZoneModal.jsx";
import {
  fetchHealth,
  fetchBins,
  fetchZones,
  fetchZoneSummary,
  fetchRecentMoves,
  moveBinToZone,
} from "./api.js";

export default function App() {
  const [demoMode, setDemoMode] = useState(false);
  const [filters, setFilters] = useState({});
  const [zoneFilter, setZoneFilter] = useState("");
  const [bins, setBins] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [zones, setZones] = useState([]);
  const [zoneSummary, setZoneSummary] = useState({});
  const [recentMoves, setRecentMoves] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [movingBin, setMovingBin] = useState(null);

  const refreshZoneData = useCallback(async () => {
    const [zonesRes, summaryRes, movesRes] = await Promise.all([
      fetchZones(),
      fetchZoneSummary(),
      fetchRecentMoves(),
    ]);
    setZones(zonesRes.zones);
    setZoneSummary(summaryRes.summary);
    setRecentMoves(movesRes.moves);
  }, []);

  const loadBins = useCallback(async (activeFilters, nextCursor) => {
    setLoading(true);
    setError(null);
    try {
      const query = { ...activeFilters, limit: 50 };
      if (nextCursor) query.cursor = nextCursor;
      const res = await fetchBins(query);
      const results = res?.data?.result || [];
      setBins((prev) => (nextCursor ? [...prev, ...results] : results));
      setHasMore(Boolean(res?.pagination?.next));
      setCursor(
        res?.pagination?.next
          ? new URL(res.pagination.next, window.location.origin).searchParams.get(
              "cursor"
            )
          : null
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHealth().then((res) => setDemoMode(Boolean(res.demoMode))).catch(() => {});
  }, []);

  useEffect(() => {
    refreshZoneData();
  }, [refreshZoneData]);

  useEffect(() => {
    loadBins(filters, null);
  }, [filters, loadBins]);

  async function handleApplyFilters(newFilters) {
    setFilters(newFilters);
  }

  async function handleConfirmMove(binId, zone, movedBy) {
    await moveBinToZone(binId, zone, movedBy);
    setBins((prev) =>
      prev.map((b) =>
        b.binId === binId
          ? { ...b, inventoryZone: zone, inventoryZoneUpdatedAt: new Date().toISOString() }
          : b
      )
    );
    setMovingBin(null);
    await refreshZoneData();
  }

  const visibleBins = zoneFilter
    ? bins.filter((b) => b.inventoryZone === zoneFilter)
    : bins;

  return (
    <div className="app">
      <header className="app-header">
        <h1>Harvest Bin Inventory</h1>
        <p className="app-subtitle">
          Live bin data from Hectre, with local zone tracking for moving
          inventory through your facility.
        </p>
      </header>

      {demoMode && (
        <p className="demo-banner">
          Demo mode: no Hectre credentials configured, showing sample bin
          data. Add HECTRE_CLIENT_ID / HECTRE_API_KEY to server/.env for live
          data.
        </p>
      )}

      <ZoneSummary summary={zoneSummary} />

      <Filters
        onApply={handleApplyFilters}
        zoneFilter={zoneFilter}
        zones={zones}
        onZoneFilterChange={setZoneFilter}
      />

      {error && <p className="error">{error}</p>}

      <BinTable bins={visibleBins} onMove={setMovingBin} />

      {hasMore && (
        <button
          className="secondary load-more"
          disabled={loading}
          onClick={() => loadBins(filters, cursor)}
        >
          {loading ? "Loading..." : "Load more"}
        </button>
      )}

      <section className="activity-section">
        <h2>Recent zone moves</h2>
        <RecentActivity moves={recentMoves} />
      </section>

      {movingBin && (
        <MoveZoneModal
          bin={movingBin}
          zones={zones}
          onCancel={() => setMovingBin(null)}
          onConfirm={handleConfirmMove}
        />
      )}
    </div>
  );
}
