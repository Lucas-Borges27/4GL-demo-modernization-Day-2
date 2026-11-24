/* stock.html - equivalente a d4_stock.4gl (add/query/update/delete eram stubs no 4GL; regras novas) */
var mode = 'entry';   // entry | query | browse
var filter = {};
var pos = 0, total = 0;
var current = null;

function fill(s) {
  current = s;
  $('stockNum').value = s ? s.stockNum : '';
  $('manuCode').value = s ? s.manuCode : '';
  $('manuSel').value = s ? s.manuCode : '';
  $('manuName').value = s && s.manuName ? s.manuName : '';
  $('description').value = s && s.description != null ? s.description : '';
  $('unitPrice').value = s ? s.unitPrice : '';
  $('unit').value = s && s.unit != null ? s.unit : '';
  $('unitDescr').value = s && s.unitDescr != null ? s.unitDescr : '';
}

function setMode(m) {
  mode = m;
  $('stockNum').readOnly = m === 'browse';
  $('manuCode').readOnly = m === 'browse';
  $('manuSel').disabled = m === 'browse';
  $('btnRun').classList.toggle('hidden', m !== 'query');
  $('browse').classList.toggle('hidden', m !== 'browse');
  $('hint').textContent =
    m === 'query' ? 'Enter criteria (stock number, manufacturer code, description), then Run query' :
    m === 'browse' ? 'Browse the stock items found; Update-stock or Delete-stock act on the one shown' :
    'Fill in the stock data and press Add-stock';
}

function clearForm() { fill(null); filter = {}; pos = 0; total = 0; setMode('entry'); }

function body() {
  var price = $('unitPrice').value.trim();
  return {
    description: $('description').value.trim(),
    unitPrice: price === '' ? undefined : Number(price),
    unit: $('unit').value.trim(),
    unitDescr: $('unitDescr').value.trim()
  };
}

async function addStock() {
  clearMessage();
  if (mode !== 'entry') { showMessage('error', 'Press Clear before adding a new stock item'); return; }
  var b = body();
  var sn = $('stockNum').value.trim();
  if (sn !== '') b.stockNum = Number(sn);
  var mc = $('manuCode').value.trim().toUpperCase();
  if (mc !== '') b.manuCode = mc;
  try {
    var s = await api('/stock', { method: 'POST', body: b });
    fill(s);
    showMessage('ok', 'Stock data entered (' + s.stockNum + '/' + s.manuCode + ')');
  } catch (e) { showError(e); }
}

function startQuery() {
  clearMessage();
  fill(null);
  setMode('query');
  $('stockNum').focus();
}

async function fetchAt(n) {
  var qs = new URLSearchParams(Object.assign({ page: n, size: 1 }, filter));
  try { return await api('/stock?' + qs.toString()); } catch (e) { showError(e); return null; }
}

function show(r) {
  total = r.totalElements;
  pos = r.page;
  fill(r.content[0]);
  $('pos').textContent = pos + ' of ' + total;
}

async function runQuery() {
  clearMessage();
  filter = {};
  var sn = $('stockNum').value.trim();
  if (sn) filter.stockNum = sn;
  var mc = $('manuCode').value.trim();
  if (mc) filter.manuCode = mc;
  var d = $('description').value.trim();
  if (d) filter.description = d;
  var r = await fetchAt(1);
  if (!r) return;
  if (r.totalElements === 0) { fill(null); showMessage('error', 'No stock item satisfies query'); return; }
  setMode('browse');
  show(r);
}

async function go(target) {
  clearMessage();
  var n = target === 'first' ? 1 : target === 'last' ? total : target === 'next' ? pos + 1 : pos - 1;
  if (n < 1 || n > total) { showMessage('error', 'No more stock items in this direction'); return; }
  var r = await fetchAt(n);
  if (r && r.content.length) show(r);
}

async function updateStock() {
  clearMessage();
  if (!current) { showMessage('error', 'No stock item has been selected; use the Find-stock option'); return; }
  try {
    var s = await api('/stock/' + current.stockNum + '/' + encodeURIComponent(current.manuCode), { method: 'PUT', body: body() });
    fill(s);
    showMessage('ok', 'Stock data modified');
  } catch (e) { showError(e); }
}

async function deleteStock() {
  clearMessage();
  if (!current) { showMessage('error', 'No stock item has been selected; use the Find-stock option'); return; }
  if (!confirm('Are you sure you want to delete this stock item?')) { showMessage('error', 'Deletion aborted'); return; }
  try {
    await api('/stock/' + current.stockNum + '/' + encodeURIComponent(current.manuCode), { method: 'DELETE' });
    clearForm();
    showMessage('ok', 'Stock item deleted');
  } catch (e) { showError(e); }
}

async function loadManufacturers() {
  try {
    var list = await api('/manufacturers');
    $('manuSel').innerHTML = '<option value=""></option>' + list.map(function (m) {
      return '<option value="' + esc(m.manuCode) + '">' + esc(m.manuCode) + ' - ' + esc(m.manuName) + '</option>';
    }).join('');
  } catch (e) { showError(e); }
}

document.addEventListener('DOMContentLoaded', function () {
  $('btnAdd').addEventListener('click', addStock);
  $('btnFind').addEventListener('click', startQuery);
  $('btnRun').addEventListener('click', runQuery);
  $('btnUpdate').addEventListener('click', updateStock);
  $('btnDelete').addEventListener('click', deleteStock);
  $('btnClear').addEventListener('click', function () { clearMessage(); clearForm(); });
  $('btnFirst').addEventListener('click', function () { go('first'); });
  $('btnPrev').addEventListener('click', function () { go('prev'); });
  $('btnNext').addEventListener('click', function () { go('next'); });
  $('btnLast').addEventListener('click', function () { go('last'); });
  $('manuSel').addEventListener('change', function () { $('manuCode').value = this.value; });
  $('manuCode').addEventListener('input', function () { this.value = this.value.toUpperCase(); });
  $('stockForm').addEventListener('submit', function (e) { e.preventDefault(); });
  loadManufacturers();
  clearForm();
});
