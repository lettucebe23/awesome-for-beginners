export default function ZoneSummary({ summary }) {
  const entries = Object.entries(summary || {});
  if (entries.length === 0) return null;

  return (
    <div className="zone-summary">
      {entries.map(([zone, count]) => (
        <div className="zone-card" key={zone}>
          <div className="zone-card-count">{count}</div>
          <div className="zone-card-label">{zone}</div>
        </div>
      ))}
    </div>
  );
}
