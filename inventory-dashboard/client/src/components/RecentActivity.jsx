export default function RecentActivity({ moves }) {
  if (!moves || moves.length === 0) {
    return <p className="empty-state">No zone moves recorded yet.</p>;
  }

  return (
    <ul className="activity-list">
      {moves.map((move, i) => (
        <li key={`${move.zoneKey}-${move.movedAt}-${i}`}>
          <span className="activity-bin">
            {move.growerName ? `${move.growerName} / ` : ""}
            {move.binId || move.zoneKey}
          </span>
          {move.fromZone ? (
            <>
              {" "}
              moved from <strong>{move.fromZone}</strong> to{" "}
              <strong>{move.toZone}</strong>
            </>
          ) : (
            <>
              {" "}
              assigned to <strong>{move.toZone}</strong>
            </>
          )}
          {move.movedBy && <> by {move.movedBy}</>}
          <span className="activity-time">
            {new Date(move.movedAt).toLocaleString()}
          </span>
        </li>
      ))}
    </ul>
  );
}
