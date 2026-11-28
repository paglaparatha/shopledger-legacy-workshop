var assert = require('node:assert/strict');
var test = require('node:test');
var coupons = require('../../lib/coupons');

test('CURRENT BEHAVIOUR: checkout rejects SAVE10 below its minimum and caps its discount', function () {
  assert.equal(coupons.validate('SAVE10', 499).valid, false);
  assert.equal(coupons.validate(' save10 ', 2000).discount, 150);
});

test('CURRENT BEHAVIOUR: coupon validation distinguishes missing, invalid and expired codes', function () {
  assert.deepEqual(coupons.validate('', 500), { valid: true, code: '', discount: 0 });
  assert.equal(coupons.validate('BOGUS', 500).error, 'Invalid coupon code: BOGUS');
  assert.equal(coupons.validate('DIWALI20', 2000).error, 'Coupon DIWALI20 has expired');
  assert.equal(coupons.calculateDiscount(300, 'FLAT50'), 50);
  assert.equal(coupons.calculateDiscount(299, 'FLAT50'), 0);
  assert.deepEqual(coupons.listActive().map(coupon => coupon.code), ['SAVE10', 'FLAT50', 'WELCOME', 'WHOLESALE15']);
});
