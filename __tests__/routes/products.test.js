var assert = require('node:assert/strict');
var test = require('node:test');
var router = require('../../routes/products');
var store = require('../../lib/store');

test('CURRENT BEHAVIOUR: the catalog exposes stock minus reservations and the HSN GST slab', function (t) {
  var request = { method: 'GET', query: {} };
  var db = { products: [{ id: 1, name: 'Rice', hsn: '1006', price: 100, stock: 6, reserved: 2 }] };
  t.mock.method(store, 'read', function () { return db; });
  t.mock.method(store, 'write', function () {});
  var response = {
    status: t.mock.fn(function () { return this; }),
    json: t.mock.fn()
  };
  var route = router.stack.find(layer => layer.route.path === '/products');

  route.handle(request, response, assert.ifError);

  var result = response.json.mock.calls[0].arguments[0];
  assert.equal(result[0].sellable, 4);
  assert.equal(result[0].gstPercent, 5);
});

test('CURRENT BEHAVIOUR: catalog filters by category and SKU and coupons exclude expired codes', function (t) {
  t.mock.method(store, 'read', function () {
    return { products: [
      { id: 1, name: 'Rice', category: 'Grains' },
      { id: 2, name: 'Tea', sku: 'MATCH-2', category: 'Beverages' }
    ] };
  });
  var response = { json: t.mock.fn() };
  var products = router.stack.find(layer => layer.route.path === '/products');
  var coupons = router.stack.find(layer => layer.route.path === '/coupons');

  products.handle({ method: 'GET', query: { category: 'beverages', search: 'match' } }, response, assert.ifError);
  coupons.handle({ method: 'GET', query: {} }, response, assert.ifError);

  assert.deepEqual(response.json.mock.calls[0].arguments[0].map(product => product.id), [2]);
  assert.equal(response.json.mock.calls[1].arguments[0].some(coupon => coupon.code === 'DIWALI20'), false);
});
