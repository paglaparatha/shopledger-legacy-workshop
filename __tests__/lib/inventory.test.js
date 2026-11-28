var assert = require('node:assert/strict');
var test = require('node:test');
var inventory = require('../../lib/inventory');

test('CURRENT BEHAVIOUR: stock checks reject an exact sellable quantity but check duplicate lines individually', function () {
  var products = [{ id: 1, name: 'Rice', stock: 6, reserved: 2 }];

  assert.equal(inventory.getSellableStock(products[0]), 4);
  assert.equal(inventory.check(products, [{ id: 1, qty: 4 }]).ok, false);
  assert.equal(inventory.check(products, [{ id: 1, qty: 3 }, { id: 1, qty: 3 }]).ok, true);
});

test('CURRENT BEHAVIOUR: release reduces reservations for legacy productId lines and preserves physical stock', function () {
  var products = [{ id: 1, stock: 20, reserved: 5 }];

  inventory.release(products, [{ id: 1, qty: 2 }]);
  assert.equal(products[0].reserved, 5);
  inventory.release(products, [{ productId: 1, qty: 9 }]);
  assert.equal(products[0].reserved, 0);
  assert.equal(products[0].stock, 20);
  assert.equal(inventory.check(products, [{ id: 2, qty: 1 }]).ok, false);
});

test('CURRENT BEHAVIOUR: inventory values physical stock and counts low sellable stock', function () {
  assert.deepEqual(inventory.summarize([
    { stock: 3, reserved: 3, price: 10 },
    { stock: 6, reserved: 2, price: 5 },
    { stock: 20, price: 2 }
  ]), { totalSkus: 3, outOfStockCount: 1, lowStockCount: 1, totalValuation: 100 });
});
