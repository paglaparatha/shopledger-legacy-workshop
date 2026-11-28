var assert = require('node:assert/strict');
var test = require('node:test');
var pricing = require('../../lib/pricing');

test('CURRENT BEHAVIOUR: checkout allocates coupon discounts before taxing each HSN slab', function () {
  var totals = pricing.computeTotals([
    { hsn: '0902', price: 300, qty: 1 },
    { hsn: '0713', price: 300, qty: 1 }
  ], 'SAVE10');

  assert.deepEqual(totals.lines.map(line => [line.discount, line.taxable, line.tax]), [
    [30, 270, 48.60], [30, 270, 13.50]
  ]);
  assert.deepEqual([totals.discount, totals.tax, totals.total], [60, 62.10, 602.10]);
});

test('CURRENT BEHAVIOUR: an empty cart has no charges even with a coupon', function () {
  assert.deepEqual(pricing.computeTotals([], 'WELCOME'), {
    subtotal: 0, discount: 0, taxable: 0, tax: 0, cgst: 0, sgst: 0, total: 0, lines: []
  });
});
