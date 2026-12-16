// Demo data used when no Hectre credentials are configured, so the
// dashboard (and the local zone-move flow in particular) can be tried
// out without live API access. Shaped exactly like real /v1/bins records.
//
// Each grower gets its own single demo orchard, derived from the grower's
// name (passed in as `seed`) - growers don't share orchards in real life,
// so the mock data shouldn't mix them up either.

const VARIETIES = [
  { id: "var-gala", name: "Gala", fruitType: "Apple" },
  { id: "var-fuji", name: "Fuji", fruitType: "Apple" },
  { id: "var-honeycrisp", name: "Honeycrisp", fruitType: "Apple" },
];

const SUPERVISORS = [
  { supervisorId: "sup-1", supervisorName: "John Smith" },
  { supervisorId: "sup-2", supervisorName: "Priya Patel" },
];

const PICKERS = [
  { externalReferenceId: "pick-1", name: "Carlos Rodriguez" },
  { externalReferenceId: "pick-2", name: "Maria Garcia" },
  { externalReferenceId: "pick-3", name: "Wei Chen" },
];

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function orchardFor(seed) {
  const base = seed || "Demo";
  const name = /orchard$/i.test(base) ? base : `${base} Orchard`;
  const slug = slugify(name);
  return {
    orchardId: `orch-${slug}`,
    orchardName: name,
    orchardCode: `${slug.slice(0, 3).toUpperCase()}-001`,
  };
}

function makeBin(i, seed) {
  const seedSlug = seed ? slugify(seed) : "demo";
  const orchard = orchardFor(seed);
  const variety = VARIETIES[i % VARIETIES.length];
  const supervisor = SUPERVISORS[i % SUPERVISORS.length];
  const picker = PICKERS[i % PICKERS.length];
  const day = 1 + (i % 27);
  const effectiveDate = `2026-08-${String(day).padStart(2, "0")}`;

  return {
    binId: `demo-${seedSlug}-bin-${String(i).padStart(3, "0")}`,
    createdOnLocal: `${effectiveDate}T08:30:00.000Z`,
    modifiedOnLocal: `${effectiveDate}T09:15:00.000Z`,
    deletedOn: null,
    location: {
      orchardId: orchard.orchardId,
      orchardName: orchard.orchardName,
      orchardCode: orchard.orchardCode,
      blockId: `block-${(i % 4) + 1}`,
      blockName: `Block ${String.fromCharCode(65 + (i % 4))}`,
      subBlockId: null,
      subBlockName: null,
      lotId: `lot-${i % 5}`,
      lotName: `Lot ${42 + (i % 5)}`,
      sectorId: null,
      sectorName: null,
      rows: [1 + (i % 3), 2 + (i % 3)],
    },
    variety,
    harvest: {
      effectiveDate,
      pickNumber: 1 + (i % 3),
      binTicketId: `BT-${seedSlug.toUpperCase().slice(0, 3)}-${String(1000 + i)}`,
      volume: 300 + ((i * 17) % 150),
    },
    people: {
      supervisorId: supervisor.supervisorId,
      supervisorName: supervisor.supervisorName,
      createdById: supervisor.supervisorId,
      createdByName: supervisor.supervisorName,
      pickers: [picker],
      pickerTallies: [
        { pickerId: picker.externalReferenceId, containerType: "Bins", count: 10 + (i % 8) },
      ],
    },
    images: [],
  };
}

function matches(bin, query) {
  const checks = [
    [query.orchardName, bin.location.orchardName],
    [query.blockName, bin.location.blockName],
    [query.varietyName, bin.variety.name],
    [query.supervisorName, bin.people.supervisorName],
  ];
  for (const [filterValue, fieldValue] of checks) {
    if (filterValue && !fieldValue?.toLowerCase().includes(String(filterValue).toLowerCase())) {
      return false;
    }
  }
  if (query.effectiveDate && bin.harvest.effectiveDate !== query.effectiveDate) return false;
  if (query.binId && bin.binId !== query.binId) return false;
  if (query.pickerName) {
    const needle = String(query.pickerName).toLowerCase();
    if (!bin.people.pickers.some((p) => p.name.toLowerCase().includes(needle))) return false;
  }
  return true;
}

export function queryMockBins(query = {}, seed) {
  const allBins = Array.from({ length: 24 }, (_, i) => makeBin(i, seed));
  const filtered = allBins.filter((bin) => matches(bin, query));
  const limit = Math.min(Number(query.limit) || 100, 1000);

  let startIndex = 0;
  if (query.cursor) {
    const idx = filtered.findIndex((b) => b.binId === query.cursor);
    startIndex = idx === -1 ? 0 : idx + 1;
  }

  const page = filtered.slice(startIndex, startIndex + limit);
  const hasMore = startIndex + limit < filtered.length;
  const lastBinId = page[page.length - 1]?.binId;

  return {
    message: "Successfully fetched bins (demo data)",
    data: {
      result: page,
      count: page.length,
      limit,
    },
    pagination: {
      first: `/api/bins?limit=${limit}`,
      next: hasMore ? `/api/bins?cursor=${lastBinId}&limit=${limit}` : null,
    },
  };
}
