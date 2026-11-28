var assert = require('node:assert/strict');
var test = require('node:test');
var orders = require('../../lib/orders');

test('CURRENT BEHAVIOUR: the saved order carries through the checkout monetary fields', function () {
  var db = { orders: [], nextOrderId: 1 };
  var order = orders.add(db, {
    date: '15/11/2021', subtotal: 610, discount: 0, tax: 66.90, total: 676.90
  });

  assert.equal(db.orders[0], order);
  assert.deepEqual([order.subtotal, order.discount, order.tax, order.total], [610, 0, 66.90, 676.90]);
});

test('CURRENT BEHAVIOUR: order date ranges compare the day before the month', function () {
  var db = { orders: [
    { id: 1, date: '31/01/2022' },
    { id: 2, date: '01/02/2022' }
  ] };

  assert.deepEqual(orders.list(db, { from: '2022-02-01' }).map(order => order.id), [1, 2]);
});

test('CURRENT BEHAVIOUR: cancellation reverses Khata billing and leaves new line stock untouched', function () {
  var db = {
    products: [{ id: 1, stock: 3 }],
    customers: [{ id: 1, totalBilled: 100 }],
    orders: [],
    nextOrderId: 1
  };
  var order = orders.add(db, {
    items: [{ id: 1, qty: 2 }], paymentMode: 'khata', customerId: 1, total: 100
  });

  assert.equal(orders.cancel(db, 2).error, 'Order not found');
  assert.equal(orders.cancel(db, '1').ok, true);
  assert.equal(order.status, 'cancelled');
  assert.equal(db.customers[0].totalBilled, 0);
  assert.equal(db.products[0].stock, 3);
  assert.equal(orders.cancel(db, '1').ok, false);
});

test('CURRENT BEHAVIOUR: order filters combine status, coupon search and upper date bound', function () {
  var db = { orders: [
    { id: 1, date: '10/02/2022', coupon: 'SAVE10' },
    { id: 2, date: '12/02/2022', coupon: 'SAVE10' },
    { id: 3, date: '09/02/2022', coupon: 'SAVE10', status: 'cancelled' },
    { id: 4, date: '08/02/2022', customer: 'Another buyer' }
  ] };

  var result = orders.list(db, { status: 'completed', search: ' save10 ', to: '2022-02-10' });
  assert.deepEqual(result.map(order => order.id), [1]);
});
