import { useState } from "react";

export default function MoveZoneModal({ bin, zones, onCancel, onConfirm }) {
  const [zone, setZone] = useState(
    bin.inventoryZone === "Unassigned" ? zones[0] : bin.inventoryZone
  );
  const [movedBy, setMovedBy] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(bin.growerId, bin.binId, zone, movedBy.trim() || undefined);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Move bin {bin.harvest?.binTicketId || bin.binId}</h3>
        <p className="modal-subtitle">
          {bin.growerName && (
            <>
              Grower: <strong>{bin.growerName}</strong>
              <br />
            </>
          )}
          Current zone: <strong>{bin.inventoryZone}</strong>
        </p>
        <form onSubmit={handleSubmit}>
          <label>
            New zone
            <select value={zone} onChange={(e) => setZone(e.target.value)}>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </label>
          <label>
            Moved by (optional)
            <input
              value={movedBy}
              onChange={(e) => setMovedBy(e.target.value)}
              placeholder="Your name"
            />
          </label>
          {error && <p className="error">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" disabled={submitting}>
              {submitting ? "Moving..." : "Confirm move"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
