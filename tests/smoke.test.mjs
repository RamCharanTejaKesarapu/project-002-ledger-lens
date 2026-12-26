/**
 * LedgerLens Smoke Test Suite
 * Node.js Native Assert Tests for Core Business Logic Helpers
 */
import assert from 'node:assert/strict';
import {
  calculateTaxReserve,
  calculateRunway,
  exportToCSV,
  parseFromCSV,
  PRESETS
} from '../app.js';

console.log('Running LedgerLens Smoke Tests...');

// 1. Tax Reserve Engine Calculation Test
const testInvoices = [
  { id: '1', amount: 1000, taxRateOverride: 0.25 },
  { id: '2', amount: 5000 }
];
const tax = calculateTaxReserve(testInvoices, 0.30);
// 1000 * 0.25 = 250; 5000 * 0.30 = 1500; Total = 1750
assert.equal(tax, 1750, 'Tax reserve calculation failed');
console.log('✓ Tax Reserve engine calculation passed.');

// 2. Runway Calculation Test
const runwayRes = calculateRunway(20000, 4000, testInvoices, 30);
assert.equal(runwayRes.taxNeeded, 1750, 'Tax reserve mismatch in runway result');
assert.equal(runwayRes.netCash, 18250, 'Net cash calculation failed');
assert.equal(runwayRes.safeRunwayMonths, 4.6, 'Safe runway months calculation incorrect');
assert.equal(runwayRes.monthlyProjection.length, 12, 'Projection must contain 12 months');
console.log('✓ Cash runway engine metrics & 12-month projections passed.');

// 3. CSV Export and Parsing Roundtrip Test
const csvData = exportToCSV(PRESETS.baseline.invoices);
assert.ok(csvData.includes('Acme Software'), 'CSV export missing client name');
const reParsed = parseFromCSV(csvData);
assert.equal(reParsed.length, PRESETS.baseline.invoices.length, 'CSV re-parsed length mismatch');
assert.equal(reParsed[0].client, 'Acme Software', 'CSV client parse accuracy failed');
console.log('✓ CSV Export & Import roundtrip parsing passed.');

// 4. Presets Integrity Test
assert.ok(PRESETS['dry-spell'].cashBalance > 0, 'Dry spell preset valid');
assert.ok(PRESETS.enterprise.invoices.length >= 2, 'Enterprise preset invoices valid');
console.log('✓ Scenario presets integrity verified.');

console.log('ALL SMOKE TESTS PASSED SUCCESSFULLY!');
