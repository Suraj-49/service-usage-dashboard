const express = require('express');
const { readAndProcessData, filterRows, summarizeRows, normalizeServiceName } = require('../dataProcessor');

const router = express.Router();

function getFilters(query) {
  const filters = {};
  for (const key of ['service', 'region', 'from', 'to']) {
    const value = query[key];
    if (value !== undefined) {
      if (typeof value !== 'string' || !value.trim()) {
        const error = new Error(`Query parameter "${key}" must be a non-empty string.`);
        error.status = 400;
        throw error;
      }
      filters[key] = value.trim();
    }
  }
  for (const key of ['from', 'to']) {
    if (filters[key] && !/^\d{4}-\d{2}-\d{2}$/.test(filters[key])) {
      const error = new Error(`Query parameter "${key}" must use YYYY-MM-DD format.`);
      error.status = 400;
      throw error;
    }
  }
  if (filters.from && filters.to && filters.from > filters.to) {
    const error = new Error('The "from" date must be on or before the "to" date.');
    error.status = 400;
    throw error;
  }
  return filters;
}

function getFilteredRows(query) {
  const filters = getFilters(query);
  const data = readAndProcessData();
  return { ...data, filters, rows: filterRows(data.rows, filters) };
}

// Return individual records after applying the requested filters.
router.get('/usage', (req, res, next) => {
  try {
    const { rows } = getFilteredRows(req.query);
    res.json({ count: rows.length, data: rows });
  } catch (error) {
    next(error);
  }
});

// Summary is calculated from the exact same filtered record set as /usage.
router.get('/usage/summary', (req, res, next) => {
  try {
    const { rows, duplicateCount } = getFilteredRows(req.query);
    res.json(summarizeRows(rows, duplicateCount));
  } catch (error) {
    next(error);
  }
});

// Provide values the frontend can use to populate filter controls.
router.get('/metadata', (req, res, next) => {
  try {
    const { rows, sourceRecordCount, duplicateCount } = readAndProcessData();
    const dates = rows.map((row) => row.date).sort();
    res.json({
      services: [...new Set(rows.map((row) => normalizeServiceName(row.service)))].sort(),
      regions: [...new Set(rows.map((row) => row.region))].sort(),
      dateRange: { from: dates[0] || null, to: dates[dates.length - 1] || null },
      sourceRecordCount,
      processedRecordCount: rows.length,
      exactDuplicatesRemoved: duplicateCount,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
