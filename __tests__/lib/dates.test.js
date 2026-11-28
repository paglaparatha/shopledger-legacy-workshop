var assert = require('node:assert/strict');
var test = require('node:test');
var dates = require('../../lib/dates');

test('CURRENT BEHAVIOUR: date keys match the stored format and fiscal years start in April', function () {
  assert.equal(dates.normalizeDateKey(' 2022-04-03 '), '03/04/2022');
  assert.equal(dates.normalizeDateKey('03/04/2022'), '03/04/2022');
  assert.equal(dates.getFiscalYear('2022-03-31'), 'FY21-22');
  assert.equal(dates.getFiscalYear('2022-04-01'), 'FY22-23');
  assert.equal(dates.getFiscalYear(''), 'FY21-22');
});
