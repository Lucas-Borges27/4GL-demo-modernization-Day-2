document.addEventListener('DOMContentLoaded', () => {
  // Elementos do DOM
  const form = document.getElementById('stockForm');
  const stockNumInput = document.getElementById('stockNum');
  const manuCodeSelect = document.getElementById('manuCode');
  const descriptionInput = document.getElementById('description');
  const unitPriceInput = document.getElementById('unitPrice');
  const unitInput = document.getElementById('unit');
  const unitDescrInput = document.getElementById('unitDescr');

  const btnAddStock = document.getElementById('btnAddStock');
  const btnFindStock = document.getElementById('btnFindStock');
  const btnUpdateStock = document.getElementById('btnUpdateStock');
  const btnDeleteStock = document.getElementById('btnDeleteStock');
  const btnClearForm = document.getElementById('btnClearForm');
  const btnRefreshStock = document.getElementById('btnRefreshStock');
  const btnSave = document.getElementById('btnSave');
  const btnCancel = document.getElementById('btnCancel');

  const stockTableBody = document.getElementById('stockTableBody');
  const resultStatus = document.getElementById('resultStatus');

  // Estado da tela
  let currentMode = 'ADD'; // 'ADD', 'EDIT'
  let selectedItem = null;

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  loadManufacturers();
  loadStock();

  async function loadManufacturers() {
    try {
      const manufacturers = await API.get('/api/v1/stock/manufacturers');
      manuCodeSelect.innerHTML = '<option value="">Selecione o fabricante...</option>';
      manufacturers.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m.manuCode;
        opt.textContent = `${m.manuCode} - ${m.manuName || ''}`;
        manuCodeSelect.appendChild(opt);
      });
    } catch (e) {
      console.error('Falha ao carregar fabricantes', e);
    }
  }

  function setKeyReadOnly(readOnly) {
    // A chave (stock_num + manu_code) não é alterável no Update-stock
    stockNumInput.readOnly = readOnly;
    manuCodeSelect.disabled = readOnly;
  }

  function clearFields() {
    stockNumInput.value = '';
    manuCodeSelect.value = '';
    descriptionInput.value = '';
    unitPriceInput.value = '';
    unitInput.value = '';
    unitDescrInput.value = '';
    selectedItem = null;
    setKeyReadOnly(false);
    btnUpdateStock.disabled = true;
    btnDeleteStock.disabled = true;
  }

  function setItemData(item) {
    stockNumInput.value = item.stockNum ?? '';
    manuCodeSelect.value = item.manuCode || '';
    descriptionInput.value = item.description || '';
    unitPriceInput.value = item.unitPrice != null ? Number(item.unitPrice).toFixed(2) : '';
    unitInput.value = item.unit || '';
    unitDescrInput.value = item.unitDescr || '';
  }

  function getFormData() {
    return {
      stockNum: stockNumInput.value ? parseInt(stockNumInput.value, 10) : null,
      manuCode: manuCodeSelect.value ? manuCodeSelect.value.trim().toUpperCase() : null,
      description: descriptionInput.value.trim() || null,
      unitPrice: unitPriceInput.value !== '' ? parseFloat(unitPriceInput.value) : null,
      unit: unitInput.value.trim() || null,
      unitDescr: unitDescrInput.value.trim() || null
    };
  }

  function renderTable(items) {
    stockTableBody.innerHTML = '';
    if (!items || items.length === 0) {
      stockTableBody.innerHTML = '<tr><td colspan="7" style="text-align: center;">Nenhum produto encontrado.</td></tr>';
      resultStatus.textContent = '0 item(ns)';
      return;
    }

    resultStatus.textContent = `${items.length} item(ns). Clique em uma linha para selecionar.`;
    items.forEach(it => {
      const tr = document.createElement('tr');
      tr.style.cursor = 'pointer';
      tr.innerHTML = `
        <td style="font-weight: 700;">${esc(it.stockNum)}</td>
        <td style="color: #93c5fd;">${esc(it.manuCode || '-')}</td>
        <td>${esc(it.manuName || '-')}</td>
        <td>${esc(it.description || '-')}</td>
        <td style="font-weight: 600;">$${parseFloat(it.unitPrice || 0).toFixed(2)}</td>
        <td>${esc(it.unit || '-')}</td>
        <td>${esc(it.unitDescr || '-')}</td>
      `;
      tr.addEventListener('click', () => selectItem(it));
      stockTableBody.appendChild(tr);
    });
  }

  // Selecionar um item: habilita Update-stock / Delete-stock
  function selectItem(item) {
    selectedItem = item;
    setItemData(item);
    setKeyReadOnly(true);
    currentMode = 'EDIT';
    btnUpdateStock.disabled = false;
    btnDeleteStock.disabled = false;
    btnSave.textContent = 'Salvar Alterações (Update-stock)';
    API.showToast(`Item ${item.stockNum}/${item.manuCode} selecionado`, 'success');
  }

  async function loadStock(params) {
    try {
      const query = params ? `?${params.toString()}` : '';
      const items = await API.get(`/api/v1/stock${query}`);
      renderTable(items);
      return items;
    } catch (e) {
      stockTableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--danger);">Falha ao carregar estoque.</td></tr>';
      resultStatus.textContent = 'Erro';
      return null;
    }
  }

  function resetToAddMode() {
    clearFields();
    currentMode = 'ADD';
    btnSave.textContent = 'Salvar Item (Add-stock)';
  }

  // Add-stock
  btnAddStock.addEventListener('click', () => {
    resetToAddMode();
    stockNumInput.focus();
  });

  // Find-stock: campos preenchidos viram filtros
  btnFindStock.addEventListener('click', async () => {
    const data = getFormData();
    const params = new URLSearchParams();
    if (data.stockNum != null) params.append('stockNum', data.stockNum);
    if (data.manuCode) params.append('manuCode', data.manuCode);
    if (data.description) params.append('description', data.description);

    const items = await loadStock(params);
    if (items && items.length === 0) {
      API.showToast('No stock item satisfies query', 'warning');
    } else if (items) {
      API.showToast(`${items.length} item(ns) encontrado(s)`, 'info');
    }
  });

  // Update-stock
  btnUpdateStock.addEventListener('click', async () => {
    if (!selectedItem) {
      API.showToast('No stock item has been selected; use the Find-stock option', 'error');
      return;
    }
    await saveItem();
  });

  // Delete-stock
  btnDeleteStock.addEventListener('click', async () => {
    if (!selectedItem) {
      API.showToast('No stock item has been selected; use the Find-stock option', 'error');
      return;
    }

    const confirmed = confirm(`Are you sure you want to delete this stock item? (${selectedItem.stockNum}/${selectedItem.manuCode} - ${selectedItem.description || ''})`);
    if (!confirmed) {
      API.showToast('Deletion aborted', 'warning');
      return;
    }

    try {
      await API.delete(`/api/v1/stock/${selectedItem.stockNum}/${encodeURIComponent(selectedItem.manuCode)}`);
      API.showToast('Stock item deleted', 'success');
      resetToAddMode();
      await loadStock();
    } catch (e) {
      // Erro de regra de negócio tratado via RFC 9457 pelo API.js
    }
  });

  btnCancel.addEventListener('click', () => {
    if (currentMode === 'EDIT' && selectedItem) {
      setItemData(selectedItem);
      API.showToast('Update aborted', 'warning');
      return;
    }
    clearFields();
    API.showToast('Stock input aborted', 'warning');
  });

  btnClearForm.addEventListener('click', resetToAddMode);

  btnRefreshStock.addEventListener('click', () => loadStock());

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveItem();
  });

  async function saveItem() {
    const payload = getFormData();

    if (currentMode === 'ADD') {
      if (payload.stockNum == null || payload.stockNum < 1) {
        API.showToast('Stock number is required', 'error');
        stockNumInput.focus();
        return;
      }
      if (!payload.manuCode) {
        API.showToast('Manufacturer code is required', 'error');
        manuCodeSelect.focus();
        return;
      }
    }
    if (payload.unitPrice == null || Number.isNaN(payload.unitPrice)) {
      API.showToast('Unit price is required', 'error');
      unitPriceInput.focus();
      return;
    }

    try {
      if (currentMode === 'EDIT' && selectedItem) {
        const body = {
          description: payload.description,
          unitPrice: payload.unitPrice,
          unit: payload.unit,
          unitDescr: payload.unitDescr
        };
        const updated = await API.put(`/api/v1/stock/${selectedItem.stockNum}/${encodeURIComponent(selectedItem.manuCode)}`, body);
        API.showToast('Stock data modified', 'success');
        selectedItem = updated;
        setItemData(updated);
      } else {
        const created = await API.post('/api/v1/stock', payload);
        API.showToast('Stock data entered', 'success');
        selectItem(created);
      }
      await loadStock();
    } catch (err) {
      console.error(err);
    }
  }
});
