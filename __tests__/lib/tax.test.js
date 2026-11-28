var assert = require('node:assert/strict');
var test = require('node:test');
var tax = require('../../lib/tax');

test('CURRENT BEHAVIOUR: numeric GST overrides take precedence over HSN slabs', function () {
  assert.equal(tax.getRateForItem({ hsn: '0902', gstRate: 0 }), 0);
  assert.equal(tax.getRateForItem({ hsn: '0902', gstRate: 0.05 }), 0.05);
  assert.equal(tax.getRateForItem({ hsn: '0902', gstRate: 5 }), 0.05);
});

test('CURRENT BEHAVIOUR: unknown HSN codes and missing items use fallback GST', function () {
  assert.equal(tax.getRateForItem({ hsn: '9999', gstRate: NaN }), 0.18);
  assert.equal(tax.getRateForItem(), 0.18);
  assert.equal(tax.getSlabPercent({ hsn: '0713' }), 5);
  assert.deepEqual(tax.splitCgstSgst(0.01), { cgst: 0.01, sgst: 0 });
});
