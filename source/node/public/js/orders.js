/* orders.html - equivalente a d4_orders.4gl + orderform.per */
var MAX_ITEMS = 10;          // d4_globals.4gl:12 (p_items ARRAY[10]); orderform.per mostra 4 linhas
var SCREEN_LINES = 4;
var PREVIEW_FACTOR = 1.1;    // RN-02 (d4_orders.4gl:166)
var CUST = ['fname', 'lname', 'company', 'address1', 'address2', 'city', 'state', 'zipcode', 'phone'];
var customer = null;         // p_customer
var viewing = false;         // true quando exibindo pedido gravado (somente leitura)
var pos = 0, total = 0;      // cursor de pedidos do cliente
var activeRow = 0;

function rows() { return $('items').children; }
function cellOf(i, c) { return rows()[i].querySelector('.' + c); }

function addLine() {
  var i = rows().length;
  if (i >= MAX_ITEMS) { showMessage('error', 'An order accepts at most ' + MAX_ITEMS + ' items'); return; }
  var tr = document.createElement('tr');
  tr.innerHTML =
    '<td><input class="item" readonly value="' + (i + 1) + '"></td>' +
    '<td><input class="stock" type="number" min="1" data-field="items.' + i + '.stockNum"></td>' +
    '<td><input class="manu" maxlength="3" style="text-transform:uppercase" data-field="items.' + i + '.manuCode"></td>' +
    '<td><input class="desc" readonly></td>' +
    '<td><input class="qty" type="number" min="0" data-field="items.' + i + '.quantity"></td>' +
    '<td><input class="price num" readonly></td>' +
    '<td><input class="tot num" readonly></td>';
  $('items').appendChild(tr);
  tr.querySelector('.stock').addEventListener('change', function () { lookupItem(i); });
  tr.querySelector('.manu').addEventListener('change', function () { lookupItem(i); });
  tr.querySelector('.qty').addEventListener('change', function () { afterQuantity(i); });
  tr.querySelectorAll('input').forEach(function (e) { e.addEventListener('focus', function () { activeRow = i; }); });
}

function resetItems() {
  $('items').innerHTML = '';
  for (var i = 0; i < SCREEN_LINES; i++) addLine();
  activeRow = 0;
  recalcAll();
}

function setReadOnly(ro) {
  // shipInstruct continua editavel ao exibir um pedido: faz parte do Update-order
  ['orderDate', 'poNum'].forEach(function (f) { $(f).readOnly = ro; });
  $('items').querySelectorAll('.stock, .manu, .qty').forEach(function (e) { e.readOnly = ro; });
  $('btnAddLine').disabled = ro;
  $('btnStock').disabled = ro;
  $('btnAdd').disabled = ro;
}

// d4_orders.4gl:303-323 get_item: descricao e preco vem de stock
async function lookupItem(i) {
  var sn = cellOf(i, 'stock').value.trim();
  var mc = cellOf(i, 'manu').value.trim().toUpperCase();
  cellOf(i, 'manu').value = mc;
  cellOf(i, 'desc').value = ''; cellOf(i, 'price').value = ''; cellOf(i, 'price').dataset.v = '';
  if (sn && mc) {
    try {
      var s = await api('/stock/' + encodeURIComponent(sn) + '/' + encodeURIComponent(mc));
      cellOf(i, 'desc').value = s.description || '';
      cellOf(i, 'price').value = money(s.unitPrice);
      cellOf(i, 'price').dataset.v = s.unitPrice;
      clearMessage();
    } catch (e) { showError(e); }
  }
  itemTotal(i);
}

// d4_orders.4gl:92-102 AFTER FIELD quantity (RN-04)
function afterQuantity(i) {
  var q = cellOf(i, 'qty').value.trim();
  if (cellOf(i, 'price').dataset.v === '' || cellOf(i, 'price').dataset.v === undefined || q === '') {
    showMessage('error', 'A valid stock code, manufacturer, and quantity must all be entered');
    cellOf(i, 'stock').focus();
    return;
  }
  itemTotal(i);
}

// RN-08 (d4_orders.4gl:173-180): total = quantity x unit_price
function itemTotal(i) {
  var price = cellOf(i, 'price').dataset.v;
  var q = cellOf(i, 'qty').value.trim();
  cellOf(i, 'tot').value = price !== '' && price !== undefined && q !== '' ? money(Number(q) * Number(price)) : '';
  recalcAll();
}

// RN-02 (d4_orders.4gl:156-169): previa = soma dos totais x 1.10
function recalcAll() {
  var sum = 0;
  for (var i = 0; i < rows().length; i++) {
    var t = cellOf(i, 'tot').value;
    if (t !== '') sum += Number(t);
  }
  $('runningTotal').textContent = money(sum * PREVIEW_FACTOR);
}

// RN-09 (d4_orders.4gl:203-213): linhas vazias ignoradas; quantity 0 vai ao servidor, que a descarta
function collectItems() {
  var out = [];
  for (var i = 0; i < rows().length; i++) {
    var sn = cellOf(i, 'stock').value.trim(), mc = cellOf(i, 'manu').value.trim(), q = cellOf(i, 'qty').value.trim();
    if (!sn && !mc && !q) continue;
    var it = {};
    if (sn !== '') it.stockNum = Number(sn);
    if (mc !== '') it.manuCode = mc;
    if (q !== '') it.quantity = Number(q);
    out.push(it);
  }
  return out;
}

// ---------- cliente ----------
function showCustomer(c) {
  customer = c;
  CUST.forEach(function (f) { $(f).value = c && c[f] != null ? c[f] : ''; });
  if (c) $('customerNum').value = c.customerNum;
}

// d4_orders.4gl:32-51 query_customer: localiza o cliente (404 = nao existe)
async function findCustomer() {
  clearMessage();
  var id = $('customerNum').value.trim();
  if (!id) { showMessage('error', 'Enter a customer number'); return false; }
  try {
    showCustomer(await api('/customers/' + encodeURIComponent(id)));
    return true;
  } catch (e) { showCustomer(null); showError(e); return false; }
}

// ---------- Add-order (d4_orders.4gl:27-141) ----------
async function addOrder() {
  clearMessage();
  if (viewing) { showMessage('error', 'Press Clear before entering a new order'); return; }
  if (!customer || String(customer.customerNum) !== $('customerNum').value.trim()) {
    if (!(await findCustomer())) return;
  }
  var body = {
    customerNum: customer.customerNum,
    orderDate: $('orderDate').value || undefined,
    poNum: $('poNum').value.trim(),
    shipInstruct: $('shipInstruct').value.trim(),
    items: collectItems()
  };
  try {
    var o = await api('/orders', { method: 'POST', body: body });
    showOrder(o);
    showMessage('ok', 'Order added (Order No ' + o.orderNum + ')');
    await showInvoice(o.orderNum);
  } catch (e) { showError(e); }
}

function showOrder(o) {
  $('orderNum').value = o.orderNum;
  $('orderDate').value = o.orderDate || '';
  $('poNum').value = o.poNum || '';
  $('shipInstruct').value = o.shipInstruct || '';
  $('items').innerHTML = '';
  var n = Math.max(SCREEN_LINES, o.items.length);
  for (var i = 0; i < n; i++) addLine();
  o.items.forEach(function (it, i) {
    cellOf(i, 'stock').value = it.stockNum;
    cellOf(i, 'manu').value = it.manuCode;
    cellOf(i, 'desc').value = it.description || '';
    cellOf(i, 'qty').value = it.quantity;
    cellOf(i, 'price').value = money(it.unitPrice);
    cellOf(i, 'price').dataset.v = it.unitPrice;
    cellOf(i, 'tot').value = money(it.totalPrice);
  });
  viewing = true;
  setReadOnly(true);
  $('shipDate').value = o.shipDate || '';
  $('paidDate').value = o.paidDate || '';
  $('shipWeight').value = o.shipWeight != null ? o.shipWeight : '';
  $('shipCharge').value = o.shipCharge != null ? o.shipCharge : '';
  $('backlog').value = o.backlog ? String(o.backlog).toLowerCase() : '';
  $('shipCard').classList.remove('hidden');
  recalcAll();
}

function numOrNull(id) { var v = $(id).value.trim(); return v === '' ? null : Number(v); }

// Update-order (d4_orders.4gl:144-148): envio e pagamento (PATCH /orders/:id)
async function updateOrder() {
  clearMessage();
  if (!viewing || !$('orderNum').value) { showMessage('error', 'No order has been selected; use the Find-order option'); return; }
  var body = {
    shipInstruct: $('shipInstruct').value.trim() || null,
    backlog: $('backlog').value || null,
    shipDate: $('shipDate').value || null,
    paidDate: $('paidDate').value || null,
    shipWeight: numOrNull('shipWeight'),
    shipCharge: numOrNull('shipCharge')
  };
  try {
    var o = await api('/orders/' + $('orderNum').value, { method: 'PATCH', body: body });
    showOrder(o);
    showMessage('ok', 'Order data modified (Order No ' + o.orderNum + ')');
  } catch (e) { showError(e); }
}

// Delete-order (d4_orders.4gl:150-154): remove itens e pedido; confirma antes
async function deleteOrder() {
  clearMessage();
  if (!viewing || !$('orderNum').value) { showMessage('error', 'No order has been selected; use the Find-order option'); return; }
  var n = $('orderNum').value;
  if (!confirm('Are you sure you want to delete order ' + n + '?')) { showMessage('error', 'Deletion aborted'); return; }
  try {
    await api('/orders/' + n, { method: 'DELETE' });
    var cust = customer;
    clearAll();
    showMessage('ok', 'Order ' + n + ' deleted');
    if (cust) { $('customerNum').value = cust.customerNum; }
  } catch (e) { showError(e); }
}

// ---------- Find-order (d4_orders.4gl:234-300): pedidos do cliente, um por vez ----------
async function fetchOrder(n) {
  try {
    var r = await api('/orders?customerNum=' + customer.customerNum + '&page=' + n + '&size=1');
    total = r.totalElements;
    if (!total) return null;
    pos = r.page;
    return await api('/orders/' + r.content[0].orderNum);
  } catch (e) { showError(e); return null; }
}

async function findOrders() {
  clearMessage();
  if (!(await findCustomer())) return;
  var o = await fetchOrder(1);
  if (!o) { showMessage('error', 'No orders found for this customer'); return; }
  $('browse').classList.remove('hidden');
  showOrder(o);
  $('pos').textContent = pos + ' of ' + total;
  $('invoiceCard').classList.add('hidden');
}

async function go(target) {
  clearMessage();
  var n = target === 'first' ? 1 : target === 'last' ? total : target === 'next' ? pos + 1 : pos - 1;
  if (n < 1 || n > total) { showMessage('error', 'No more orders in this direction'); return; }
  var o = await fetchOrder(n);
  if (o) { showOrder(o); $('pos').textContent = pos + ' of ' + total; $('invoiceCard').classList.add('hidden'); }
}

// ---------- fatura (RN-03, d4_orders.4gl:326-477), calculada pelo servidor ----------
async function showInvoice(orderNum) {
  try {
    var inv = await api('/orders/' + orderNum + '/invoice');
    var L = [];
    L.push(inv.company.name.toUpperCase(), inv.company.address1, inv.company.address2, '');
    L.push('Bill To: ' + [inv.customer.fname, inv.customer.lname].filter(Boolean).join(' ') + '    Invoice No. ' + inv.order.orderNum);
    L.push('         ' + (inv.customer.company || '') + '    Invoice Date: ' + (inv.order.orderDate || ''));
    L.push('         ' + [inv.customer.city, inv.customer.state, inv.customer.zipcode].filter(Boolean).join(' ') + '    PO No. ' + (inv.order.poNum || ''));
    L.push('', ' #  Stock Code  Description        Qty    Price      Total');
    inv.items.forEach(function (i) {
      L.push(String(i.itemNum).padStart(2) + String(i.stockNum).padStart(7) + '  ' + i.manuCode.padEnd(5) + (i.description || '').padEnd(18) +
        String(i.quantity).padStart(4) + money(i.unitPrice).padStart(9) + money(i.totalPrice).padStart(11));
    });
    L.push('', 'Sub-total:'.padStart(40) + money(inv.subtotal).padStart(12));
    L.push(('Shipping Charge (' + (inv.shippingRate * 100).toFixed(1) + '%):').padStart(40) + money(inv.shippingCharge).padStart(12));
    L.push(('Sales Tax (' + (inv.salesTaxRate * 100).toFixed(1) + '%):').padStart(40) + money(inv.salesTax).padStart(12));
    L.push('Total:'.padStart(40) + money(inv.total).padStart(12));
    $('invoice').textContent = L.join('\n');
    $('invoiceCard').classList.remove('hidden');
  } catch (e) { showError(e); }
}

// ---------- catalogo de estoque (d4_orders.4gl:218-231 get_stock, CTRL-B) ----------
async function openStock() {
  var box = $('stockList');
  try {
    var r = await api('/stock?size=100');
    box.innerHTML = r.content.map(function (s) {
      return '<div data-n="' + s.stockNum + '" data-m="' + esc(s.manuCode) + '">' + s.stockNum + ' ' + esc(s.manuCode) + ' - ' +
        esc(s.manuName) + ' - ' + esc(s.description) + ' - ' + money(s.unitPrice) + '</div>';
    }).join('');
    box.querySelectorAll('div').forEach(function (d) {
      d.addEventListener('click', function () {
        cellOf(activeRow, 'stock').value = d.getAttribute('data-n');
        cellOf(activeRow, 'manu').value = d.getAttribute('data-m');
        box.classList.add('hidden');
        lookupItem(activeRow).then(function () { cellOf(activeRow, 'qty').focus(); });
      });
    });
    box.classList.toggle('hidden');
  } catch (e) { showError(e); }
}

function clearAll() {
  clearMessage();
  showCustomer(null);
  $('customerNum').value = '';
  $('orderNum').value = '';
  $('orderDate').value = new Date().toISOString().slice(0, 10); // orderform.per f010: DEFAULT = TODAY
  $('poNum').value = '';
  $('shipInstruct').value = '';
  viewing = false;
  setReadOnly(false);
  resetItems();
  $('browse').classList.add('hidden');
  $('invoiceCard').classList.add('hidden');
  $('shipCard').classList.add('hidden');
  $('stockList').classList.add('hidden');
}

document.addEventListener('DOMContentLoaded', function () {
  $('btnFindCust').addEventListener('click', findCustomer);
  $('btnAdd').addEventListener('click', addOrder);
  $('btnUpdate').addEventListener('click', updateOrder);
  $('btnDelete').addEventListener('click', deleteOrder);
  $('btnFind').addEventListener('click', findOrders);
  $('btnClear').addEventListener('click', clearAll);
  $('btnAddLine').addEventListener('click', addLine);
  $('btnStock').addEventListener('click', openStock);
  $('btnFirst').addEventListener('click', function () { go('first'); });
  $('btnPrev').addEventListener('click', function () { go('prev'); });
  $('btnNext').addEventListener('click', function () { go('next'); });
  $('btnLast').addEventListener('click', function () { go('last'); });
  $('btnInvoice').addEventListener('click', function () { if ($('orderNum').value) showInvoice($('orderNum').value); });
  clearAll();
});
