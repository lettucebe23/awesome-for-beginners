import { queryMockBins } from "./mockData.js";

const HOSTS = {
  production: "https://external.api.hectre.com",
  development: "https://external-dev.api.hectre.com",
};

// Query params the /v1/bins endpoint understands, per the API spec.
// Bracketed params (createdAt[gte], createdAt[lte]) are passed through as-is.
const PASSTHROUGH_PARAMS = [
  "binId",
  "binTicketId",
  "effectiveDate",
  "createdAt",
  "createdAt[gte]",
  "createdAt[lte]",
  "isDeleted",
  "orchardId",
  "orchardName",
  "blockId",
  "blockName",
  "lotId",
  "lotName",
  "varietyId",
  "varietyName",
  "pickNumber",
  "binMode",
  "supervisorId",
  "supervisorName",
  "pickerId",
  "pickerName",
  "cursor",
  "limit",
];

function buildAuthHeader(clientId, apiKey) {
  const encoded = Buffer.from(`${clientId}:${apiKey}`).toString("base64");
  return `Basic ${encoded}`;
}

export class HectreClient {
  constructor({ clientId, apiKey, env, growerName }) {
    this.baseUrl = HOSTS[env] || HOSTS.development;
    this.authHeader =
      clientId && apiKey ? buildAuthHeader(clientId, apiKey) : null;
    this.demoMode = !this.authHeader;
    this.growerName = growerName;
    if (this.demoMode) {
      console.warn(
        `No Hectre credentials for grower "${growerName || "default"}" - serving demo bin data instead of calling the real API.`
      );
    }
  }

  async listBins(query = {}) {
    if (this.demoMode) {
      return queryMockBins(query, this.growerName);
    }

    const url = new URL("/v1/bins", this.baseUrl);
    for (const key of PASSTHROUGH_PARAMS) {
      const value = query[key];
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, value);
    }

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: this.authHeader,
      },
    });

    const body = await response.json().catch(() => null);

    if (!response.ok) {
      const error = new Error(
        body?.message || `Hectre API request failed with ${response.status}`
      );
      error.status = response.status;
      error.body = body;
      throw error;
    }

    return body;
  }
}
