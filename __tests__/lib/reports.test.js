var assert = require('node:assert/strict');
var test = require('node:test');
var reports = require('../../lib/reports');

test('CURRENT BEHAVIOUR: reconciliation skips cancellations and counts a tax-only mismatch without adding to total delta', function () {
  var order = {
    id: 1,
    items: [{ hsn: '0902', price: 280, qty: 1 }, { hsn: '0713', price: 330, qty: 1 }],
    subtotal: 610,
    discount: 0,
    tax: 66.90,
    total: 676.90
  };
  var report = reports.getGstReconciliation({
    orders: [
      { ...order, total: 634 },
      { ...order, id: 2, tax: 109.80 },
      { ...order, id: 3, status: 'cancelled' }
    ]
  });

  assert.equal(report.totalChecked, 2);
  assert.equal(report.mismatchCount, 2);
  assert.equal(report.totalDelta, 42.90);
  assert.deepEqual(report.rows.map(row => [row.orderId, row.ledgerTax, row.invoiceTax, row.delta, row.matched]), [
    [1, 66.90, 66.90, 42.90, false],
    [2, 109.80, 66.90, 0, false]
  ]);
});

test('CURRENT BEHAVIOUR: dashboard includes pending orders in revenue and excludes cancelled orders', function () {
  var summary = reports.getDashboardSummary({
    orders: [
      { status: 'pending', subtotal: 100, total: 118, tax: 18, items: [{ price: 100, qty: 1 }] },
      { status: 'cancelled', total: 999, tax: 900, discount: 99 }
    ],
    customers: [{ id: 1, totalBilled: 100, totalSettled: 20 }]
  });

  assert.equal(summary.grossRevenue, 118);
  assert.equal(summary.totalTaxCollected, 18);
  assert.equal(summary.totalDiscountGiven, 0);
  assert.equal(summary.pendingCount, 1);
  assert.equal(summary.cancelledCount, 1);
  assert.equal(summary.activeOrdersCount, 1);
  assert.equal(summary.totalKhataReceivable, 80);
  assert.equal(summary.reconciliationMismatchCount, 0);
});
