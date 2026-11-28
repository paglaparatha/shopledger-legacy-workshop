var assert = require('node:assert/strict');
var test = require('node:test');
var router = require('../../routes/customers');
var store = require('../../lib/store');

test('CURRENT BEHAVIOUR: the settlement route passes string amounts through to the ledger', function (t) {
  var request = { method: 'POST', query: {} };
  var db = { customers: [{ id: 1, name: 'Customer', totalSettled: 10 }], nextSettlementId: 1 };
  request.params = { id: '1' };
  request.body = { amount: '5' };
  t.mock.method(store, 'read', function () { return db; });
  var save = t.mock.method(store, 'write', function () {});
  var response = {
    status: t.mock.fn(function () { return this; }),
    json: t.mock.fn()
  };
  var route = router.stack.find(layer => layer.route.path === '/customers/:id/settle');

  route.handle(request, response, assert.ifError);

  var result = response.json.mock.calls[0].arguments[0];
  assert.equal(response.status.mock.calls[0].arguments[0], 201);
  assert.equal(result.customer.totalSettled, '105');
  assert.equal(save.mock.calls[0].arguments[0], db);
});

test('CURRENT BEHAVIOUR: customers lists the latest 25 settlements and rejected settlements do not write', function (t) {
  var db = { customers: [{ id: 1, totalBilled: 100 }], settlements: Array.from({ length: 26 }, (_, id) => ({ id: id })) };
  t.mock.method(store, 'read', function () { return db; });
  var save = t.mock.method(store, 'write', function () {});
  var response = { status: t.mock.fn(function () { return this; }), json: t.mock.fn() };
  var list = router.stack.find(layer => layer.route.path === '/customers');
  var settle = router.stack.find(layer => layer.route.path === '/customers/:id/settle');

  list.handle({ method: 'GET' }, response, assert.ifError);
  settle.handle({ method: 'POST', params: { id: '1' }, body: { amount: 0 } }, response, assert.ifError);

  assert.equal(response.json.mock.calls[0].arguments[0].customers[0].balance, 100);
  assert.equal(response.json.mock.calls[0].arguments[0].settlements.length, 25);
  assert.equal(response.status.mock.calls[0].arguments[0], 400);
  assert.equal(save.mock.calls.length, 0);
});
