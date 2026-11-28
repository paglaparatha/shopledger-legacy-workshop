var assert = require('node:assert/strict');
var test = require('node:test');
var fs = require('node:fs');
var path = require('node:path');
var vm = require('node:vm');

test('CURRENT BEHAVIOUR: browser boot requests the catalog, customers, dashboard and reconciliation', function () {
  var requests = [];
  function XMLHttpRequest() {}
  XMLHttpRequest.prototype.open = function (method, url) { this.request = [method, url]; };
  XMLHttpRequest.prototype.send = function () { requests.push(this.request); };
  var document = {
    getElementById: function () { return {}; },
    querySelectorAll: function () { return []; }
  };
  var source = fs.readFileSync(path.join(__dirname, '../../../public/js/app.js'), 'utf8');

  vm.runInNewContext(source, { document: document, window: {}, XMLHttpRequest: XMLHttpRequest });

  assert.deepEqual(requests, [
    ['GET', '/api/products'],
    ['GET', '/api/customers'],
    ['GET', '/api/reports/dashboard'],
    ['GET', '/api/reports/gst-reconciliation']
  ]);
});
