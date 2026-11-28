var assert = require('node:assert/strict');
var test = require('node:test');
var router = require('../../routes/reports');
var store = require('../../lib/store');

test('CURRENT BEHAVIOUR: preview reports an ineligible coupon and returns undiscounted totals', function (t) {
  var request = { method: 'POST', query: {} };
  var db = { products: [{ id: 1, name: 'Rice', hsn: '1006', price: 100 }] };
  request.body = { items: [{ id: 1, qty: 2 }], coupon: 'SAVE10' };
  t.mock.method(store, 'read', function () { return db; });
  var save = t.mock.method(store, 'write', function () {});
  var response = {
    status: t.mock.fn(function () { return this; }),
    json: t.mock.fn()
  };
  var route = router.stack.find(layer => layer.route.path === '/pricing/preview');

  route.handle(request, response, assert.ifError);

  var result = response.json.mock.calls[0].arguments[0];
  assert.equal(result.couponStatus.valid, false);
  assert.equal(result.totals.total, 210);
  assert.equal(save.mock.calls.length, 0);
});

test('CURRENT BEHAVIOUR: dashboard and reconciliation expose invoice mismatches', function (t) {
  var db = {
    orders: [{ id: 1, items: [{ hsn: '0713', price: 100, qty: 1 }], subtotal: 100, total: 92, tax: 5 }],
    auditLog: [{ action: 'ORDER_CREATED' }]
  };
  t.mock.method(store, 'read', function () { return db; });
  var response = { json: t.mock.fn() };

  for (var path of ['/reports/dashboard', '/reports/gst-reconciliation']) {
    var route = router.stack.find(layer => layer.route.path === path);
    route.handle({ method: 'GET', query: {} }, response, assert.ifError);
  }

  var dashboard = response.json.mock.calls[0].arguments[0];
  var reconciliation = response.json.mock.calls[1].arguments[0];
  assert.equal(dashboard.summary.reconciliationMismatchCount, 1);
  assert.equal(dashboard.recentAudit.length, 1);
  assert.equal(reconciliation.rows[0].delta, 13);
});

test('CURRENT BEHAVIOUR: admin export requires the configured key and returns the supplied store snapshot', function (t) {
  var config = require('../../config');
  var db = { orders: [] };
  var read = t.mock.method(store, 'read', function () { return db; });
  var response = { sendStatus: t.mock.fn(), json: t.mock.fn() };
  var route = router.stack.find(layer => layer.route.path === '/admin/export');

  route.handle({ method: 'GET', query: {} }, response, assert.ifError);
  assert.equal(response.sendStatus.mock.calls[0].arguments[0], 403);
  assert.equal(read.mock.calls.length, 0);
  route.handle({ method: 'GET', query: { key: config.adminKey } }, response, assert.ifError);
  assert.equal(response.json.mock.calls[0].arguments[0], db);
});
