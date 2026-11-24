/* reports.html - equivalente a d4_report.4gl (Labels e Accounts-receivable existiam; Backlog e Stock-list eram stubs) */
var current = 'labels';

// Labels: CONSTRUCT ON customer.* (d4_report.4gl:55)
var CUST_FIELDS = [
  ['customerNum', 'Number', 'number'], ['fname', 'Owner Name (first)'], ['lname', 'Owner Name (last)'], ['company', 'Company'],
  ['address1', 'Address'], ['address2', 'Address (2)'], ['city', 'City'], ['state', 'State'], ['zipcode', 'Zipcode'], ['phone', 'Telephone']
];

var REPORTS = {
  labels: {
    title: 'CUSTOMER LABELS',
    hint: 'Use query-by-example to select the customer list (* and ? are wildcards). Labels are ordered by zipcode.',
    fields: CUST_FIELDS,
    path: '/reports/labels',
    render: renderLabels
  },
  ar: {
    title: 'ACCOUNTS RECEIVABLE',
    hint: 'Current unpaid orders, grouped by customer. Optionally restrict to one customer number.',
    fields: [['customerNum', 'Customer Number', 'number']],
    path: '/reports/accounts-receivable',
    render: renderAr
  },
  backlog: {
    title: 'BACKLOGGED ORDERS',
    hint: 'Orders with backlog = y. Optionally restrict to one customer number.',
    fields: [['customerNum', 'Customer Number', 'number']],
    path: '/reports/backlog',
    render: renderBacklog
  },
  stock: {
    title: 'STOCK LIST',
    hint: 'Stock available. Optionally filter by stock number, manufacturer code or description.',
    fields: [['stockNum', 'Stock Number', 'number'], ['manuCode', 'Manufacturer Code'], ['description', 'Description']],
    path: '/reports/stock-list',
    render: renderStock
  }
};

function pick(key) {
  current = key;
  var r = REPORTS[key];
  ['labels', 'ar', 'backlog', 'stock'].forEach(function (k) {
    var id = { labels: 'tabLabels', ar: 'tabAr', backlog: 'tabBacklog', stock: 'tabStock' }[k];
    $(id).classList.toggle('active', k === key);
  });
  $('title').textContent = r.title;
  $('hint').textContent = r.hint;
  $('repForm').innerHTML = r.fields.map(function (f) {
    return '<div class="field"><label for="f_' + f[0] + '">' + esc(f[1]) + '</label>' +
      '<input id="f_' + f[0] + '" class="w-20"' + (f[2] === 'number' ? ' type="number" min="1"' : '') + '></div>';
  }).join('');
  $('out').innerHTML = '';
  $('btnPrint').disabled = true;
  clearMessage();
}

function qs() {
  var p = new URLSearchParams();
  REPORTS[current].fields.forEach(function (f) {
    var v = $('f_' + f[0]).value.trim();
    if (v) p.set(f[0], v);
  });
  var s = p.toString();
  return s ? '?' + s : '';
}

async function run() {
  clearMessage();
  var r = REPORTS[current];
  try {
    var data = await api(r.path + qs());
    $('out').innerHTML = r.render(data);
    $('btnPrint').disabled = false;
  } catch (e) { $('out').innerHTML = ''; $('btnPrint').disabled = true; showError(e); }
}

function empty(msg) { return '<p class="hint">' + esc(msg) + '</p>'; }

// d4_report.4gl:105-126 labels_report
function renderLabels(list) {
  if (!list.length) return empty('No customer satisfies query');
  return '<p class="status">' + list.length + ' label(s)</p><div class="labels">' + list.map(function (l) {
    return '<div class="label">' + l.lines.map(esc).join('\n') + '</div>';
  }).join('') + '</div>';
}

// d4_report.4gl:192-241 ar_report
function renderAr(rep) {
  if (!rep.customers.length) return empty('No unpaid orders');
  var today = new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  return '<h3 style="margin:0">' + esc(rep.company.name) + '</h3><p class="status" style="margin:0 0 8px">' + esc(rep.title) + ' - ' + esc(today) + '</p>' +
    rep.customers.map(function (c) {
      var name = [c.fname, c.lname].filter(Boolean).join(' ') + (c.company ? '/' + c.company : '');
      return '<table class="report-table"><caption style="text-align:left;font-weight:600;padding:10px 8px 4px">' + esc(name) + '</caption>' +
        '<thead><tr><th>Order Date</th><th>Order Number</th><th>Ship Date</th><th class="num">Amount</th></tr></thead><tbody>' +
        c.orders.map(function (o) {
          return '<tr><td>' + esc(o.orderDate || '') + '</td><td>' + o.orderNum + '</td><td>' + esc(o.shipDate || '') + '</td><td class="num">' + money(o.amount) + '</td></tr>';
        }).join('') +
        '<tr class="sum"><td colspan="3"></td><td class="num">' + money(c.total) + '</td></tr></tbody></table>';
    }).join('');
}

function renderBacklog(list) {
  if (!list.length) return empty('No backlogged orders');
  return '<table class="report-table"><thead><tr><th>Order</th><th>Order Date</th><th>Customer</th><th>Company</th><th>PO Number</th><th class="num">Amount</th></tr></thead><tbody>' +
    list.map(function (o) {
      return '<tr><td>' + o.orderNum + '</td><td>' + esc(o.orderDate || '') + '</td><td>' + o.customerNum + ' ' + esc([o.fname, o.lname].filter(Boolean).join(' ')) +
        '</td><td>' + esc(o.company || '') + '</td><td>' + esc(o.poNum || '') + '</td><td class="num">' + money(o.amount) + '</td></tr>';
    }).join('') + '</tbody></table>';
}

function renderStock(list) {
  if (!list.length) return empty('No stock items found');
  return '<table class="report-table"><thead><tr><th>Stock No.</th><th>Code</th><th>Manufacturer</th><th>Description</th><th>Unit</th><th class="num">Unit Price</th></tr></thead><tbody>' +
    list.map(function (s) {
      return '<tr><td>' + s.stockNum + '</td><td>' + esc(s.manuCode) + '</td><td>' + esc(s.manuName || '') + '</td><td>' + esc(s.description || '') +
        '</td><td>' + esc(s.unit || '') + '</td><td class="num">' + money(s.unitPrice) + '</td></tr>';
    }).join('') + '</tbody></table>';
}

document.addEventListener('DOMContentLoaded', function () {
  $('tabLabels').addEventListener('click', function () { pick('labels'); });
  $('tabAr').addEventListener('click', function () { pick('ar'); });
  $('tabBacklog').addEventListener('click', function () { pick('backlog'); });
  $('tabStock').addEventListener('click', function () { pick('stock'); });
  $('btnRun').addEventListener('click', run);
  $('btnPrint').addEventListener('click', function () { window.print(); });
  $('repForm').addEventListener('submit', function (e) { e.preventDefault(); run(); });
  pick('labels');
});
