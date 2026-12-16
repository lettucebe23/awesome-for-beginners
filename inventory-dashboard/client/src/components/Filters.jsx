import { useState } from "react";

const EMPTY = {
  orchardName: "",
  blockName: "",
  varietyName: "",
  effectiveDate: "",
  "createdAt[gte]": "",
  "createdAt[lte]": "",
  supervisorName: "",
  pickerName: "",
};

export default function Filters({
  onApply,
  zoneFilter,
  zones,
  onZoneFilterChange,
  growerFilter,
  growers,
  onGrowerFilterChange,
}) {
  const [form, setForm] = useState(EMPTY);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    onApply(form);
  }

  function handleReset() {
    setForm(EMPTY);
    onApply(EMPTY);
    onZoneFilterChange("");
    onGrowerFilterChange("");
  }

  return (
    <form className="filters" onSubmit={handleSubmit}>
      <div className="filters-grid">
        <label>
          Orchard
          <input
            value={form.orchardName}
            onChange={(e) => update("orchardName", e.target.value)}
            placeholder="e.g. North Valley"
          />
        </label>
        <label>
          Block
          <input
            value={form.blockName}
            onChange={(e) => update("blockName", e.target.value)}
            placeholder="e.g. Block A"
          />
        </label>
        <label>
          Variety
          <input
            value={form.varietyName}
            onChange={(e) => update("varietyName", e.target.value)}
            placeholder="e.g. Gala"
          />
        </label>
        <label>
          Effective date
          <input
            type="date"
            value={form.effectiveDate}
            onChange={(e) => update("effectiveDate", e.target.value)}
          />
        </label>
        <label>
          Created from
          <input
            type="date"
            value={form["createdAt[gte]"]}
            onChange={(e) => update("createdAt[gte]", e.target.value)}
          />
        </label>
        <label>
          Created to
          <input
            type="date"
            value={form["createdAt[lte]"]}
            onChange={(e) => update("createdAt[lte]", e.target.value)}
          />
        </label>
        <label>
          Supervisor
          <input
            value={form.supervisorName}
            onChange={(e) => update("supervisorName", e.target.value)}
            placeholder="e.g. Smith"
          />
        </label>
        <label>
          Picker
          <input
            value={form.pickerName}
            onChange={(e) => update("pickerName", e.target.value)}
            placeholder="e.g. Garcia"
          />
        </label>
        <label>
          Grower
          <select
            value={growerFilter}
            onChange={(e) => onGrowerFilterChange(e.target.value)}
          >
            <option value="">All growers</option>
            {growers.map((grower) => (
              <option key={grower.id} value={grower.id}>
                {grower.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Zone (local)
          <select value={zoneFilter} onChange={(e) => onZoneFilterChange(e.target.value)}>
            <option value="">All zones</option>
            <option value="Unassigned">Unassigned</option>
            {zones.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="filters-actions">
        <button type="submit">Apply filters</button>
        <button type="button" className="secondary" onClick={handleReset}>
          Reset
        </button>
      </div>
    </form>
  );
}
