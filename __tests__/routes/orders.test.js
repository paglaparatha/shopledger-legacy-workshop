var assert = require('node:assert/strict');
var test = require('node:test');
var router = require('../../routes/orders');
var store = require('../../lib/store');

test('CURRENT BEHAVIOUR: placement saves checkout totals using catalog prices and omits the line GST rate', function (t) {
  var request = { method: 'POST', query: {} };
  var db = { products: [{ id: 1, name: 'Rice', hsn: '1006', price: 100, stock: 6 }], orders: [], nextOrderId: 1 };
  request.body = { items: [{ id: 1, qty: 2, price: 1 }] };
  t.mock.method(store, 'read', function () { return db; });
  var save = t.mock.method(store, 'write', function () {});
  var response = {
    status: t.mock.fn(function () { return this; }),
    json: t.mock.fn()
  };
  var route = router.stack.find(layer => layer.route.path === '/orders' && layer.route.methods.post);

  route.handle(request, response, assert.ifError);

  var result = response.json.mock.calls[0].arguments[0];
  assert.equal(response.status.mock.calls[0].arguments[0], 201);
  assert.equal(result.total, 210);
  assert.equal(result.items[0].gstRate, undefined);
  assert.equal(db.products[0].stock, 4);
  assert.equal(save.mock.calls[0].arguments[0], db);
});

function dispatch(method, path, fields) {
  var result = { status: 200 };
  var response = {
    status: function (code) { result.status = code; return this; },
    json: function (body) { result.body = body; }
  };
  var request = { method: method, query: {}, ...fields };
  var route = router.stack.find(layer => layer.route.path === path && layer.route.methods[method.toLowerCase()]);
  route.handle(request, response, assert.ifError);
  return result;
}

test('CURRENT BEHAVIOUR: checkout rejects invalid carts and failed Khata billing before writing', function (t) {
  var db = {
    products: [{ id: 1, name: 'Rice', hsn: '1006', price: 100, stock: 6 }],
    customers: [{ id: 1, name: 'Buyer', creditLimit: 50 }],
    orders: []
  };
  t.mock.method(store, 'read', function () { return db; });
  var save = t.mock.method(store, 'write', function () {});
  var items = [{ id: 1, qty: 1 }];

  for (var [body, status, error] of [
    [{}, 400, /Pick at least one/],
    [{ items: [{ id: 2 }] }, 400, /Unknown product/],
    [{ items: [{ id: 1, qty: 6 }] }, 409, /out of stock/],
    [{ items: items, coupon: 'SAVE10' }, 400, /minimum order subtotal/],
    [{ items: items, paymentMode: 'khata' }, 400, /registered Khata/],
    [{ items: items, paymentMode: 'khata', customerId: 1 }, 409, /credit limit exceeded/]
  ]) {
    var result = dispatch('POST', '/orders', { body: body });
    assert.equal(result.status, status);
    assert.match(result.body.error, error);
  }

  assert.equal(save.mock.calls.length, 0);
  assert.equal(db.products[0].stock, 6);
});

test('CURRENT BEHAVIOUR: order routes list and look up a billed Khata order and cancel it once', function (t) {
  var db = {
    products: [{ id: 1, name: 'Rice', hsn: '1006', price: 100, stock: 6 }],
    customers: [{ id: 1, name: 'Buyer', creditLimit: 200 }],
    orders: [], nextOrderId: 1
  };
  t.mock.method(store, 'read', function () { return db; });
  var save = t.mock.method(store, 'write', function () {});
  var created = dispatch('POST', '/orders', {
    body: { items: [{ id: 1, qty: 0 }], paymentMode: 'KHATA', customerId: 1, status: 'pending' }
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.customer, 'Buyer');
  assert.equal(db.customers[0].totalBilled, 105);
  assert.equal(dispatch('GET', '/orders', { query: { status: 'pending' } }).body.length, 1);
  assert.equal(dispatch('GET', '/orders/:id', { params: { id: '1' } }).body.total, 105);
  assert.equal(dispatch('GET', '/orders/:id', { params: { id: '2' } }).status, 404);

  var cancelled = dispatch('POST', '/orders/:id/cancel', { params: { id: '1' }, body: { reason: 'Customer request' } });
  assert.equal(cancelled.body.cancelReason, 'Customer request');
  assert.equal(db.customers[0].totalBilled, 0);
  assert.equal(dispatch('POST', '/orders/:id/cancel', { params: { id: '1' } }).status, 400);
  assert.equal(save.mock.calls.length, 2);
});
