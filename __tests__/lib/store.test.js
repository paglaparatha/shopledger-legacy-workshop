var assert = require('node:assert/strict');
var test = require('node:test');
var store = require('../../lib/store');

test('CURRENT BEHAVIOUR: audit entries are newest first and limited to 100', function () {
  var db = {};
  for (var i = 0; i <= 100; i++) {
    store.appendAudit(db, 'TEST', String(i));
  }

  assert.equal(db.auditLog.length, 100);
  assert.equal(db.auditLog[0].details, '100');
  assert.equal(db.auditLog[99].details, '1');
});

test('CURRENT BEHAVIOUR: JSON reads and writes populate missing collections and counters', function (t) {
  var fs = require('node:fs');
  var read = t.mock.method(fs, 'readFileSync', function () { return '{"orders":[{"id":12}]}'; });
  var write = t.mock.method(fs, 'writeFileSync', function () {});
  var db = store.read();
  store.write({ products: [{ id: 1 }] });

  assert.equal(read.mock.calls[0].arguments[1], 'utf8');
  assert.deepEqual(db.orders, [{ id: 12 }]);
  assert.deepEqual(db.customers, []);
  assert.equal(db.nextOrderId, 1001);
  assert.equal(db.nextSettlementId, 501);
  assert.deepEqual(JSON.parse(write.mock.calls[0].arguments[1]), {
    products: [{ id: 1 }], orders: [], customers: [], settlements: [], auditLog: [],
    nextOrderId: 1001, nextSettlementId: 501
  });
});
