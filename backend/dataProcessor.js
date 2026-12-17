const fs = require('node:fs');
const path = require('node:path');

const DATA_FILE = path.resolve(__dirname, '../data/service-usage.json');

// Compare service names consistently, while leaving the source JSON untouched.
function normalizeServiceName(service) {
  return String(service || '').trim().toLowerCase();
}

function readAndProcessData() {
  const sourceText = fs.readFileSync(DATA_FILE, 'utf8');
  const sourceRows = JSON.parse(sourceText);
  if (!Array.isArray(sourceRows)) {
    throw new Error('The service usage data must be a JSON array.');
  }

  // JSON-string keys let us drop only fully identical records.
  const seen = new Set();
  let duplicateCount = 0;
  const rows = [];
  for (const sourceRow of sourceRows) {
    const key = JSON.stringify(sourceRow);
    if (seen.has(key)) {
      duplicateCount += 1;
      continue;
    }
    seen.add(key);

    // Keep the original service spelling for transparency and add a normalized
    // field that the API can use for consistent grouping and filtering.
    rows.push({
      ...sourceRow,
      originalService: sourceRow.service,
      service: normalizeServiceName(sourceRow.service),
    });
  }

  return { rows, sourceRecordCount: sourceRows.length, duplicateCount };
}

function filterRows(rows, filters = {}) {
  const service = filters.service ? normalizeServiceName(filters.service) : null;
  return rows.filter((row) => {
    if (service && row.service !== service) return false;
    if (filters.region && row.region !== filters.region) return false;
    if (filters.from && row.date < filters.from) return false;
    if (filters.to && row.date > filters.to) return false;
    return true;
  });
}

function summarizeRows(rows, duplicateCount = 0) {
  const requests = rows.reduce((sum, row) => sum + row.requests, 0);
  const errors = rows.reduce((sum, row) => sum + row.errors, 0);
  // Ignore null latency values and never include invalid negative costs.
  const latencyRows = rows.filter((row) => Number.isFinite(row.p95_ms));
  const validCostRows = rows.filter((row) => Number.isFinite(row.cost_usd) && row.cost_usd >= 0);
  const negativeCostRows = rows.filter((row) => Number.isFinite(row.cost_usd) && row.cost_usd < 0);
  const nullLatencyRows = rows.filter((row) => row.p95_ms == null);
  const inconsistentNameRows = rows.filter((row) => row.originalService !== row.service);

  // This flags the known suspicious row, but intentionally keeps it under
  // payments-api; no automatic correction is made.
  const suspiciousRows = rows.filter((row) =>
    row.date === '2026-10-19' &&
    row.originalService === 'Payments-API' &&
    row.requests >= 500000
  );

  const dataQualityIssues = [];
  if (duplicateCount > 0) {
    dataQualityIssues.push({
      type: 'exact_duplicates_removed',
      count: duplicateCount,
      message: `${duplicateCount} exact duplicate record(s) were removed during processing.`,
    });
  }
  if (nullLatencyRows.length > 0) {
    dataQualityIssues.push({
      type: 'null_latency',
      count: nullLatencyRows.length,
      message: 'Null p95_ms values are excluded from the latency average.',
    });
  }
  if (negativeCostRows.length > 0) {
    dataQualityIssues.push({
      type: 'negative_cost',
      count: negativeCostRows.length,
      records: negativeCostRows.map(({ date, service, region, cost_usd }) => ({ date, service, region, cost_usd })),
      message: 'Negative costs are excluded from cost totals.',
    });
  }
  if (inconsistentNameRows.length > 0) {
    dataQualityIssues.push({
      type: 'inconsistent_service_name',
      count: inconsistentNameRows.length,
      records: inconsistentNameRows.map(({ date, originalService, service }) => ({ date, originalService, normalizedService: service })),
      message: 'Service spelling is normalized for grouping; the original spelling is retained in originalService.',
    });
  }
  if (suspiciousRows.length > 0) {
    dataQualityIssues.push({
      type: 'possible_mislabeled_service',
      count: suspiciousRows.length,
      records: suspiciousRows.map(({ date, originalService, service, requests }) => ({ date, originalService, normalizedService: service, requests })),
      message: 'This October 19 record may be mislabeled. It remains under payments-api and was not reassigned.',
    });
  }

  return {
    recordCount: rows.length,
    totalRequests: requests,
    totalErrors: errors,
    errorRate: requests === 0 ? 0 : errors / requests,
    averageP95Ms: latencyRows.length === 0
      ? null
      : latencyRows.reduce((sum, row) => sum + row.p95_ms, 0) / latencyRows.length,
    totalCostUsd: validCostRows.reduce((sum, row) => sum + row.cost_usd, 0),
    dataQualityIssues,
  };
}

module.exports = { readAndProcessData, filterRows, summarizeRows, normalizeServiceName };
