var assert = require('node:assert/strict');
var test = require('node:test');
var ledger = require('../../lib/ledger');

test('CURRENT BEHAVIOUR: a string settlement amount concatenates with the stored total', function () {
  var db = { customers: [{ id: 1, totalBilled: 100, totalSettled: 10 }], nextSettlementId: 1 };
  var result = ledger.recordSettlement(db, 1, '5');

  assert.equal(result.ok, true);
  assert.equal(result.settlement.amount, 5);
  assert.equal(result.customer.totalSettled, '105');
  assert.equal(result.customer.balance, -5);
});

test('CURRENT BEHAVIOUR: Khata permits billing at the limit and rejects a subsequent charge', function () {
  var db = { customers: [{ id: 1, name: 'Buyer', openingBalance: 20, creditLimit: 100 }] };

  assert.equal(ledger.chargeOrderToKhata(db, 2, 1).ok, false);
  assert.equal(ledger.chargeOrderToKhata(db, '1', 80).ok, true);
  assert.equal(ledger.chargeOrderToKhata(db, 1, 1).ok, false);
  assert.equal(ledger.listCustomers(db)[0].balance, 100);
  ledger.reverseOrderDebit(db, 2, 80);
  ledger.reverseOrderDebit(db, 1, 100);
  assert.equal(ledger.listCustomers(db)[0].totalBilled, 0);
  assert.equal(ledger.listCustomers(db)[0].balance, 20);
});

test('CURRENT BEHAVIOUR: settlements reject an unknown customer or a nonpositive amount', function () {
  var db = { customers: [{ id: 1 }] };

  assert.equal(ledger.recordSettlement(db, 2, 5).error, 'Customer not found');
  assert.equal(ledger.recordSettlement(db, 1, -1).error, 'Settlement amount must be greater than zero');
  assert.equal(db.settlements, undefined);
});
