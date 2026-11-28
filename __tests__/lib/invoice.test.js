var assert = require('node:assert/strict');
var test = require('node:test');
var invoice = require('../../lib/invoice');
var orders = require('../../lib/orders');
var pricing = require('../../lib/pricing');

function billedOrder(items, coupon) {
  var db = { orders: [], nextOrderId: 1 };
  var totals = pricing.computeTotals(items, coupon);
  return orders.add(db, {
    date: '15/11/2021',
    items: items,
    coupon: coupon,
    subtotal: totals.subtotal,
    discount: totals.discount,
    tax: totals.tax,
    total: totals.total
  });
}

function mixedSlabOrder() {
  return billedOrder([
    { id: 1, name: 'Tea', hsn: '0902', price: 140, qty: 2 },
    { id: 2, name: 'Pulses', hsn: '0713', price: 165, qty: 2 }
  ]);
}

test('CURRENT BEHAVIOUR: invoice and checkout both use HSN slabs for lines without gstRate', function () {
  var order = mixedSlabOrder();
  var checkout = pricing.computeTotals(order.items, order.coupon);
  var figures = invoice.computeInvoiceFigures(order);

  assert.equal(order.subtotal, 610);
  assert.deepEqual(checkout.lines.map(line => [line.gstPercent, line.tax]), [[18, 50.40], [5, 16.50]]);
  assert.deepEqual([checkout.cgst, checkout.sgst, order.tax, order.total], [33.45, 33.45, 66.90, 676.90]);
  assert.deepEqual(figures.rows.map(row => [row.gstPercent, row.lineTax]), [[18, 50.40], [5, 16.50]]);
  assert.deepEqual([figures.cgst, figures.sgst, figures.tax, figures.total], [33.45, 33.45, 66.90, 676.90]);
});

test('CURRENT BEHAVIOUR: printable invoice warns when the saved total differs from shared pricing', function () {
  var order = mixedSlabOrder();
  order.total = 634;
  var html = invoice.render(order);

  assert.match(html, /CGST \+ SGST \(Total GST\)<\/td><td class="r">₹66\.90/);
  assert.match(html, /Invoice Total<\/td><td class="r">₹676\.90/);
  assert.match(html, /Invoice computed total \(₹676\.90\) differs from Order Ledger recorded total \(₹634\.00\) by \+₹42\.90/);
});

test('CURRENT BEHAVIOUR: checkout and invoice cap SAVE10 and tax the discounted amount', function () {
  var order = billedOrder([{ name: 'Rice', hsn: '1006', gstRate: 5, price: 2000, qty: 1 }], 'SAVE10');
  var figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual([order.discount, order.tax, order.total], [150, 92.50, 1942.50]);
  assert.deepEqual([figures.discount, figures.tax, figures.total], [150, 92.50, 1942.50]);
});

test('CURRENT BEHAVIOUR: invoice honors zero and decimal GST overrides', function () {
  var order = billedOrder([
    { name: 'Zero override', gstRate: 0, price: 100, qty: 1 },
    { name: 'Decimal override', gstRate: 0.05, price: 100, qty: 1 }
  ]);
  var checkout = pricing.computeTotals(order.items);
  var figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual(checkout.lines.map(line => line.tax), [0, 5]);
  assert.deepEqual(figures.rows.map(row => row.lineTax), [0, 5]);
});

test('CURRENT BEHAVIOUR: invoice sums rounded row taxes like checkout', function () {
  var order = billedOrder([
    { name: 'First line', gstRate: 5, price: 0.10, qty: 1 },
    { name: 'Second line', gstRate: 5, price: 0.10, qty: 1 }
  ]);
  var figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual(figures.rows.map(row => row.lineTax), [0.01, 0.01]);
  assert.deepEqual([order.tax, order.total], [0.02, 0.22]);
  assert.deepEqual([figures.tax, figures.cgst, figures.sgst, figures.total], [0.02, 0.01, 0.01, 0.22]);
});

test('CURRENT BEHAVIOUR: invoices skip below-minimum flat coupons and inactive coupons', function () {
  var flat = invoice.computeInvoiceFigures({ items: [{ price: 20, qty: 1 }], coupon: 'FLAT50' });
  var expired = invoice.computeInvoiceFigures({ items: [{ price: 100, qty: 1 }], coupon: 'DIWALI20' });

  assert.deepEqual([flat.discount, flat.total], [0, 23.60]);
  assert.deepEqual([expired.discount, expired.total], [0, 118]);
});

test('CURRENT BEHAVIOUR: a matching invoice has no discrepancy notice', function () {
  var order = billedOrder([{ name: 'Tea & <Spices>', price: 100, qty: 1 }]);

  assert.match(invoice.render(order), /Tea &amp; &lt;Spices&gt;/);
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
  assert.deepEqual(invoice.computeInvoiceFigures({}).rows, []);
});

test('REGRESSION: printable invoice matches the amount billed for mixed GST slabs', function () {
  var order = mixedSlabOrder();
  var html = invoice.render(order);

  assert.match(html, /Invoice Total<\/td><td class="r">₹676\.90/);
  assert.match(html, /CGST \+ SGST \(Total GST\)<\/td><td class="r">₹66\.90/);
  assert.match(html, /5%<\/td><td class="r">₹16\.50/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});
