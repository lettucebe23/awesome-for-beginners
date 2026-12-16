export default function BinTable({ bins, onMove }) {
  if (bins.length === 0) {
    return <p className="empty-state">No bins match the current filters.</p>;
  }

  return (
    <table className="bin-table">
      <thead>
        <tr>
          <th>Grower</th>
          <th>Bin Ticket</th>
          <th>Orchard</th>
          <th>Block</th>
          <th>Variety</th>
          <th>Effective Date</th>
          <th>Volume</th>
          <th>Supervisor</th>
          <th>Zone</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {bins.map((bin) => (
          <tr key={`${bin.growerId}:${bin.binId}`}>
            <td>{bin.growerName || "—"}</td>
            <td>{bin.harvest?.binTicketId || "—"}</td>
            <td>{bin.location?.orchardName || "—"}</td>
            <td>{bin.location?.blockName || "—"}</td>
            <td>{bin.variety?.name || "—"}</td>
            <td>{bin.harvest?.effectiveDate || "—"}</td>
            <td>{bin.harvest?.volume ?? "—"}</td>
            <td>{bin.people?.supervisorName || "—"}</td>
            <td>
              <span
                className={`zone-pill ${
                  bin.inventoryZone === "Unassigned" ? "zone-pill-empty" : ""
                }`}
              >
                {bin.inventoryZone}
              </span>
            </td>
            <td>
              <button className="link-button" onClick={() => onMove(bin)}>
                Move
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
