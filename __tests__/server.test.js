var assert = require('node:assert/strict');
var test = require('node:test');
var app = require('../server');
var store = require('../lib/store');

test('CURRENT BEHAVIOUR: the printable invoice route returns 404 for an unknown order', function (t) {
  t.mock.method(store, 'read', function () { return { orders: [] }; });
  var route = app._router.stack.find(layer => layer.route && layer.route.path === '/orders/:id/invoice');
  var response = {
    status: t.mock.fn(function () { return this; }),
    send: t.mock.fn()
  };

  route.handle({ method: 'GET', params: { id: '42' } }, response);

  assert.equal(response.status.mock.calls[0].arguments[0], 404);
  assert.equal(response.send.mock.calls[0].arguments[0], 'Order not found');
});

test('CURRENT BEHAVIOUR: the invoice route sends printable HTML for an existing order', function (t) {
  t.mock.method(store, 'read', function () {
    return { orders: [{ id: 42, items: [{ hsn: '0713', price: 100, qty: 1 }], total: 105 }] };
  });
  var route = app._router.stack.find(layer => layer.route && layer.route.path === '/orders/:id/invoice');
  var response = { send: t.mock.fn() };

  route.handle({ method: 'GET', params: { id: '42' } }, response, assert.ifError);

  assert.match(response.send.mock.calls[0].arguments[0], /Invoice Total<\/td><td class="r">₹105\.00/);
});
