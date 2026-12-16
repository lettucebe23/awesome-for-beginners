import { useCallback, useEffect, useState } from "react";
import Filters from "./components/Filters.jsx";
import BinTable from "./components/BinTable.jsx";
import ZoneSummary from "./components/ZoneSummary.jsx";
import RecentActivity from "./components/RecentActivity.jsx";
import MoveZoneModal from "./components/MoveZoneModal.jsx";
import {
  fetchHealth,
  fetchGrowers,
  fetchBins,
  fetchZones,
  fetchZoneSummary,
  fetchRecentMoves,
  moveBinToZone,
} from "./api.js";

export default function App() {
  const [demoMode, setDemoMode] = useState(false);
  const [growers, setGrowers] = useState([]);
  const [filters, setFilters] = useState({});
  const [zoneFilter, setZoneFilter] = useState("");
  const [growerFilter, setGrowerFilter] = useState("");
  const [bins, setBins] = useState([]);
  const [cursors, setCursors] = useState({});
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

  const loadBins = useCallback(async (activeFilters, nextCursors) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchBins(
        { ...activeFilters, limit: 50 },
        nextCursors || {}
      );
      const results = res?.data?.result || [];
      const isFirstPage = !nextCursors || Object.keys(nextCursors).length === 0;
      setBins((prev) => (isFirstPage ? results : [...prev, ...results]));
      setHasMore(Boolean(res?.pagination?.hasMore));
      setCursors(res?.pagination?.nextCursors || {});
      if (res?.errors?.length) {
        setError(`Some growers failed to load: ${res.errors.join("; ")}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHealth().then((res) => setDemoMode(Boolean(res.demoMode))).catch(() => {});
    fetchGrowers().then((res) => setGrowers(res.growers)).catch(() => {});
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

  async function handleConfirmMove(growerId, binId, zone, movedBy) {
    await moveBinToZone(growerId, binId, zone, movedBy);
    setBins((prev) =>
      prev.map((b) =>
        b.growerId === growerId && b.binId === binId
          ? { ...b, inventoryZone: zone, inventoryZoneUpdatedAt: new Date().toISOString() }
          : b
      )
    );
    setMovingBin(null);
    await refreshZoneData();
  }

  const visibleBins = bins.filter((b) => {
    if (zoneFilter && b.inventoryZone !== zoneFilter) return false;
    if (growerFilter && b.growerId !== growerFilter) return false;
    return true;
  });

  return (
    <div className="app">
      <header className="app-header">
        <h1>Harvest Bin Inventory</h1>
        <p className="app-subtitle">
          Combined bin data from {growers.length || "your"} grower
          {growers.length === 1 ? "" : "s"}, with local zone tracking for
          moving inventory through your facility.
        </p>
      </header>

      {demoMode && (
        <p className="demo-banner">
          Demo mode: no Hectre credentials configured for any grower, showing
          sample bin data. List real growers with their clientId/apiKey in
          server/growers.json for live data.
        </p>
      )}

      <ZoneSummary summary={zoneSummary} />

      <Filters
        onApply={handleApplyFilters}
        zoneFilter={zoneFilter}
        zones={zones}
        onZoneFilterChange={setZoneFilter}
        growerFilter={growerFilter}
        growers={growers}
        onGrowerFilterChange={setGrowerFilter}
      />

      {error && <p className="error">{error}</p>}

      <BinTable bins={visibleBins} onMove={setMovingBin} />

      {hasMore && (
        <button
          className="secondary load-more"
          disabled={loading}
          onClick={() => loadBins(filters, cursors)}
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
