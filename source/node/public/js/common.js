/* Utilitarios compartilhados pelas telas. */
function $(id) { return document.getElementById(id); }

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function money(n) { return (Number(n) || 0).toFixed(2); }

/** Chama a API; em erro lanca o problem+json (RFC 9457) em err.problem. */
async function api(path, opts) {
  opts = opts || {};
  var init = { method: opts.method || 'GET', headers: {} };
  if (opts.body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(opts.body);
  }
  var res = await fetch('/api' + path, init);
  if (res.status === 204) return null;
  var data = null;
  try { data = await res.json(); } catch (e) { data = null; }
  if (!res.ok) {
    var err = new Error((data && data.detail) || res.statusText);
    err.problem = data || { status: res.status, title: res.statusText, detail: res.statusText };
    throw err;
  }
  return data;
}

function clearMessage() {
  var box = $('msg');
  box.className = 'alert';
  box.innerHTML = '';
  document.querySelectorAll('input.invalid').forEach(function (e) { e.classList.remove('invalid'); });
}

function showMessage(kind, text, violations) {
  var box = $('msg');
  var html = esc(text);
  if (violations && violations.length) {
    html += '<ul>' + violations.map(function (v) {
      return '<li><b>' + esc(v.field) + '</b>: ' + esc(v.message) + '</li>';
    }).join('') + '</ul>';
  }
  box.className = 'alert show ' + kind;
  box.innerHTML = html;
}

/** Exibe o erro na tela e marca os campos citados em violations. */
function showError(err) {
  var p = err && err.problem;
  if (!p) { showMessage('error', (err && err.message) || 'Unexpected error'); return; }
  showMessage('error', p.status + ' ' + p.title + ' - ' + p.detail, p.violations);
  (p.violations || []).forEach(function (v) {
    var el = $(v.field) || document.querySelector('[data-field="' + v.field + '"]');
    if (el) el.classList.add('invalid');
  });
}
