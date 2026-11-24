/* customer.html - equivalente a d4_cust.4gl + custform.per */
var FIELDS = ['fname', 'lname', 'company', 'address1', 'address2', 'city', 'state', 'zipcode', 'phone'];
var mode = 'entry';   // entry (INPUT) | query (CONSTRUCT) | browse (cursor)
var filter = {};      // criterios do CONSTRUCT
var pos = 0;          // posicao atual no cursor (1..total)
var total = 0;
var current = null;   // cliente exibido (p_customer)
var states = null;
var many = false;     // Many-add ativo (d4_cust.4gl:23-26, add_customer(TRUE))

function readForm() {
  var d = {};
  FIELDS.forEach(function (f) { d[f] = $(f).value.trim(); });
  d.state = d.state.toUpperCase();
  return d;
}

function fill(c) {
  current = c;
  $('customerNum').value = c ? c.customerNum : '';
  FIELDS.forEach(function (f) { $(f).value = c && c[f] != null ? c[f] : ''; });
}

function setMode(m) {
  mode = m;
  $('customerNum').readOnly = m !== 'query';           // f000 e NOENTRY, exceto como criterio de consulta
  $('btnRun').classList.toggle('hidden', m !== 'query');
  $('browse').classList.toggle('hidden', m !== 'browse');
  $('hint').textContent =
    m === 'query' ? 'Enter criteria for selection (* and ? are wildcards), then Run query' :
    m === 'browse' ? 'Browse the customers found; Update-cust or Delete-cust act on the one shown' :
    'Fill in the customer data and press One-add';
}

function clearForm() {
  fill(null);
  filter = {}; pos = 0; total = 0;
  $('stateList').classList.add('hidden');
  setMode('entry');
}

// d4_cust.4gl:75-97 add_customer / input_cust
async function addCustomer() {
  clearMessage();
  if (mode !== 'entry') { showMessage('error', 'Press Clear before adding a new customer'); return; }
  try {
    var c = await api('/customers', { method: 'POST', body: readForm() });
    fill(c);
    showMessage('ok', 'Customer data entered (Number ' + c.customerNum + ')');
    if (many) { fill(null); showMessage('ok', 'Customer data entered (Number ' + c.customerNum + ') - enter the next one or press Done'); $('fname').focus(); }
  } catch (e) { showError(e); }
}

// d4_cust.4gl:78-83 add_customer(TRUE): WHILE input_cust() ... "Multiple insert completed"
function setMany(on) {
  many = on;
  $('btnManyDone').classList.toggle('hidden', !on);
  $('btnMany').classList.toggle('hidden', on);
}

async function manyAdd() {
  clearMessage();
  if (mode !== 'entry') { showMessage('error', 'Press Clear before adding new customers'); return; }
  setMany(true);
  showMessage('ok', 'Many-add: fill in each customer and press One-add; press Done to finish');
}

function manyDone() {
  clearMessage();
  setMany(false);
  clearForm();
  showMessage('ok', 'Multiple insert completed');
}

// d4_cust.4gl:100-176 query_customer (CONSTRUCT)
function startQuery() {
  clearMessage();
  fill(null);
  setMode('query');
  $('customerNum').focus();
}

async function runQuery() {
  clearMessage();
  filter = {};
  var num = $('customerNum').value.trim();
  if (num) filter.customerNum = num;
  FIELDS.forEach(function (f) { var v = $(f).value.trim(); if (v) filter[f] = v; });
  var r = await fetchAt(1);
  if (!r) return;
  if (r.totalElements === 0) {
    fill(null);
    showMessage('error', 'No customer satisfies query');
    return;
  }
  setMode('browse');
  show(r);
}

async function fetchAt(n) {
  var qs = new URLSearchParams(Object.assign({ page: n, size: 1 }, filter));
  try { return await api('/customers?' + qs.toString()); }
  catch (e) { showError(e); return null; }
}

function show(r) {
  total = r.totalElements;
  pos = r.page;
  fill(r.content[0]);
  $('pos').textContent = pos + ' of ' + total;
}

// d4_cust.4gl:132-151 FETCH NEXT / PREVIOUS / FIRST / LAST
async function go(target) {
  clearMessage();
  var n = target === 'first' ? 1 : target === 'last' ? total : target === 'next' ? pos + 1 : pos - 1;
  if (n < 1 || n > total) {
    showMessage('error', 'No more customers in this direction');
    return;
  }
  var r = await fetchAt(n);
  if (r && r.content.length) show(r);
}

// d4_cust.4gl:179-207 update_customer
async function updateCustomer() {
  clearMessage();
  if (!current) { showMessage('error', 'No customer has been selected; use the Find-cust option'); return; }
  try {
    var c = await api('/customers/' + current.customerNum, { method: 'PUT', body: readForm() });
    fill(c);
    showMessage('ok', 'Customer data modified');
  } catch (e) { showError(e); }
}

// d4_cust.4gl:210-241 delete_customer (RN-06: 409 quando ha pedidos; confirma antes)
async function deleteCustomer() {
  clearMessage();
  if (!current) { showMessage('error', 'No customer has been selected; use the Find-cust option'); return; }
  if (!confirm('Are you sure you want to delete this customer row?')) {
    showMessage('error', 'Deletion aborted');
    return;
  }
  try {
    await api('/customers/' + current.customerNum, { method: 'DELETE' });
    clearForm();
    showMessage('ok', 'Customer entry deleted');
  } catch (e) { showError(e); }
}

// d4_cust.4gl:260-283 statehelp: lista de estados para escolha
async function openStates() {
  try {
    if (!states) states = await api('/states');
    var box = $('stateList');
    box.innerHTML = states.map(function (s) {
      return '<div data-code="' + esc(s.code) + '">' + esc(s.code) + ' - ' + esc(s.name) + '</div>';
    }).join('');
    box.querySelectorAll('div').forEach(function (d) {
      d.addEventListener('click', function () { $('state').value = d.getAttribute('data-code'); box.classList.add('hidden'); });
    });
    box.classList.toggle('hidden');
  } catch (e) { showError(e); }
}

document.addEventListener('DOMContentLoaded', function () {
  $('btnAdd').addEventListener('click', addCustomer);
  $('btnMany').addEventListener('click', manyAdd);
  $('btnManyDone').addEventListener('click', manyDone);
  $('btnFind').addEventListener('click', function () { setMany(false); startQuery(); });
  $('btnRun').addEventListener('click', runQuery);
  $('btnUpdate').addEventListener('click', updateCustomer);
  $('btnDelete').addEventListener('click', deleteCustomer);
  $('btnClear').addEventListener('click', function () { clearMessage(); setMany(false); clearForm(); });
  $('btnFirst').addEventListener('click', function () { go('first'); });
  $('btnPrev').addEventListener('click', function () { go('prev'); });
  $('btnNext').addEventListener('click', function () { go('next'); });
  $('btnLast').addEventListener('click', function () { go('last'); });
  $('btnStates').addEventListener('click', openStates);
  $('state').addEventListener('input', function () { this.value = this.value.toUpperCase(); }); // UPSHIFT
  $('custForm').addEventListener('submit', function (e) { e.preventDefault(); });
  clearForm();
});
