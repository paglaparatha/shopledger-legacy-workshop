var assert = require('node:assert/strict');
var test = require('node:test');
var config = require('../config');

test('CURRENT BEHAVIOUR: shop config defines HSN slabs and the fallback GST rate', function () {
  assert.equal(config.tax.defaultRate, 0.18);
  assert.equal(config.tax.hsnSlabs['0713'], 5);
  assert.equal(config.tax.hsnSlabs['0902'], 18);
});
