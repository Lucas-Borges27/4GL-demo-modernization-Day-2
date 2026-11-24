document.addEventListener('DOMContentLoaded', () => {
  // Elementos do Cliente
  const custNumInput = document.getElementById('custNum');
  const custNameInput = document.getElementById('custName');
  const custCompanyInput = document.getElementById('custCompany');
  const custAddressInput = document.getElementById('custAddress');
  const custCityStateZipInput = document.getElementById('custCityStateZip');
  const custPhoneInput = document.getElementById('custPhone');
  const btnSearchCustModal = document.getElementById('btnSearchCustModal');

  // Elementos do Cabeçalho
  const orderNumInput = document.getElementById('orderNum');
  const orderDateInput = document.getElementById('orderDate');
  const poNumInput = document.getElementById('poNum');
  const shipInstructInput = document.getElementById('shipInstruct');

  // Elementos da Grade
  const itemsTableBody = document.getElementById('itemsTableBody');
  const btnAddItemRow = document.getElementById('btnAddItemRow');
  const runningTotalValue = document.getElementById('runningTotalValue');
  const btnSubmitOrder = document.getElementById('btnSubmitOrder');

  // Ações Principais
  const btnAddOrder = document.getElementById('btnAddOrder');
  const btnFindOrder = document.getElementById('btnFindOrder');
  const btnUpdateOrder = document.getElementById('btnUpdateOrder');
  const btnDeleteOrder = document.getElementById('btnDeleteOrder');
  const btnClearOrder = document.getElementById('btnClearOrder');
  const btnInvoice = document.getElementById('btnInvoice');

  // Modal de Pedidos
  const ordersListModal = document.getElementById('ordersListModal');
  const ordersListTitle = document.getElementById('ordersListTitle');
  const ordersModalTableBody = document.getElementById('ordersModalTableBody');
  const btnCloseOrdersModal = document.getElementById('btnCloseOrdersModal');

  // Constante de Multiplicador (RN-13)
  const SCREEN_MULTIPLIER = 1.10;

  let currentCustomer = null;
  let stockCatalog = [];

  // Inicialização
  initOrderForm();
  loadStockCatalog();

  function initOrderForm() {
    clearOrderForm();
    // Default = TODAY (forms/orderform.per:42)
    orderDateInput.value = new Date().toISOString().split('T')[0];
    // Inicia com 4 linhas em branco conforme SCREEN RECORD s_items[4]
    for (let i = 0; i < 4; i++) {
      addItemRow();
    }
  }

  async function loadStockCatalog() {
    try {
      stockCatalog = await API.get('/api/v1/stock');
    } catch (e) {
      console.error('Falha ao carregar catálogo de estoque', e);
    }
  }

  function clearOrderForm() {
    custNumInput.value = '';
    custNameInput.value = '';
    custCompanyInput.value = '';
    custAddressInput.value = '';
    custCityStateZipInput.value = '';
    custPhoneInput.value = '';
    orderNumInput.value = '';
    poNumInput.value = '';
    shipInstructInput.value = '';
    itemsTableBody.innerHTML = '';
    currentCustomer = null;
    updateRunningTotal();
  }

  // Carrega cliente ao sair do campo ou teclar Enter
  custNumInput.addEventListener('change', async () => {
    const custId = parseInt(custNumInput.value, 10);
    if (!custId) {
      currentCustomer = null;
      return;
    }
    try {
      currentCustomer = await API.get(`/api/v1/customers/${custId}`);
      populateCustomer(currentCustomer);
    } catch (e) {
      currentCustomer = null;
      custNameInput.value = '';
      custCompanyInput.value = '';
      custAddressInput.value = '';
      custCityStateZipInput.value = '';
      custPhoneInput.value = '';
    }
  });

  function populateCustomer(c) {
    if (!c) return;
    custNumInput.value = c.customerNum;
    custNameInput.value = `${c.fname || ''} ${c.lname || ''}`.trim();
    custCompanyInput.value = c.company || '';
    custAddressInput.value = `${c.address1 || ''} ${c.address2 || ''}`.trim();
    custCityStateZipInput.value = `${c.city || ''}, ${c.state || ''} ${c.zipcode || ''}`.trim();
    custPhoneInput.value = c.phone || '';
  }

  // Cadastro rápido de cliente no fluxo do pedido (RN-09 / d4_orders.4gl:32)
  const quickCustForm = document.getElementById('quickCustForm');
  const quickFields = {
    fname: document.getElementById('qcFname'),
    lname: document.getElementById('qcLname'),
    company: document.getElementById('qcCompany'),
    address1: document.getElementById('qcAddress1'),
    city: document.getElementById('qcCity'),
    state: document.getElementById('qcState'),
    zipcode: document.getElementById('qcZipcode'),
    phone: document.getElementById('qcPhone')
  };

  function closeQuickCust() {
    quickCustForm.style.display = 'none';
    Object.values(quickFields).forEach(f => { f.value = ''; });
  }

  document.getElementById('btnNewCust').addEventListener('click', () => {
    quickCustForm.style.display = 'block';
    quickFields.fname.focus();
  });

  document.getElementById('btnQuickCustCancel').addEventListener('click', closeQuickCust);

  document.getElementById('btnQuickCustSave').addEventListener('click', async () => {
    const payload = {};
    Object.entries(quickFields).forEach(([key, el]) => {
      payload[key] = el.value.trim() || null;
    });
    if (payload.state) payload.state = payload.state.toUpperCase();
    if (!payload.lname) {
      API.showToast('Last name is required', 'error');
      quickFields.lname.focus();
      return;
    }
    try {
      currentCustomer = await API.post('/api/v1/customers', payload);
      populateCustomer(currentCustomer);
      API.showToast(`Cliente #${currentCustomer.customerNum} cadastrado e selecionado`, 'success');
      closeQuickCust();
    } catch (e) {}
  });

  btnSearchCustModal.addEventListener('click', async () => {
    const term = prompt('Digite o nome ou ID do cliente para busca rápida:');
    if (!term) return;
    try {
      const isNum = /^\d+$/.test(term.trim());
      if (isNum) {
        currentCustomer = await API.get(`/api/v1/customers/${term.trim()}`);
      } else {
        const results = await API.get(`/api/v1/customers?lname=${encodeURIComponent(term.trim())}`);
        if (results && results.length > 0) {
          currentCustomer = results[0];
        } else {
          API.showToast('Nenhum cliente encontrado', 'warning');
          return;
        }
      }
      populateCustomer(currentCustomer);
      API.showToast(`Cliente #${currentCustomer.customerNum} carregado`, 'success');
    } catch (e) {}
  });

  // Linhas de Itens
  function addItemRow() {
    const currentRows = itemsTableBody.querySelectorAll('tr').length;
    if (currentRows >= 10) {
      API.showToast('Limite máximo de 10 itens por pedido atingido (regra de negócio)', 'warning');
      return;
    }

    const row = document.createElement('tr');
    const rowIndex = currentRows + 1;

    row.innerHTML = `
      <td style="text-align: center; font-weight: 600;" class="item-num">${rowIndex}</td>
      <td>
        <input type="number" class="item-stock-num" placeholder="Stock #" style="width: 100%;">
      </td>
      <td>
        <input type="text" class="item-manu-code" maxlength="3" placeholder="Code" style="width: 100%; text-transform: uppercase;">
      </td>
      <td>
        <input type="text" class="item-desc" readonly placeholder="Descrição do produto" style="width: 100%;">
      </td>
      <td>
        <input type="number" class="item-qty" min="1" max="999" placeholder="Qtd" style="width: 100%;">
      </td>
      <td>
        <input type="text" class="item-price" readonly placeholder="$0.00" style="width: 100%; text-align: right;">
      </td>
      <td>
        <input type="text" class="item-total" readonly placeholder="$0.00" style="width: 100%; text-align: right; font-weight: 600;">
      </td>
      <td style="text-align: center;">
        <button type="button" class="btn btn-sm btn-danger btn-remove-row">&times;</button>
      </td>
    `;

    itemsTableBody.appendChild(row);
    bindRowEvents(row);
    renumberRows();
  }

  btnAddItemRow.addEventListener('click', () => addItemRow());

  function renumberRows() {
    const rows = itemsTableBody.querySelectorAll('tr');
    rows.forEach((r, idx) => {
      r.querySelector('.item-num').textContent = idx + 1;
    });
  }

  function bindRowEvents(row) {
    const stockInput = row.querySelector('.item-stock-num');
    const manuInput = row.querySelector('.item-manu-code');
    const descInput = row.querySelector('.item-desc');
    const qtyInput = row.querySelector('.item-qty');
    const priceInput = row.querySelector('.item-price');
    const totalInput = row.querySelector('.item-total');
    const btnRemove = row.querySelector('.btn-remove-row');

    btnRemove.addEventListener('click', () => {
      row.remove();
      renumberRows();
      updateRunningTotal();
    });

    async function fetchStockDetails() {
      const stockNum = parseInt(stockInput.value, 10);
      const manuCode = manuInput.value.trim().toUpperCase();
      manuInput.value = manuCode;

      if (stockNum && manuCode) {
        try {
          const item = await API.get(`/api/v1/stock/${stockNum}/${manuCode}`);
          descInput.value = item.description || '';
          priceInput.value = parseFloat(item.unitPrice || 0).toFixed(2);
          calculateRowTotal();
        } catch (e) {
          descInput.value = '';
          priceInput.value = '';
          totalInput.value = '';
          updateRunningTotal();
        }
      }
    }

    function calculateRowTotal() {
      const qty = parseInt(qtyInput.value, 10) || 0;
      const unitPrice = parseFloat(priceInput.value) || 0;
      const total = qty * unitPrice;
      totalInput.value = total > 0 ? total.toFixed(2) : '';
      updateRunningTotal();
    }

    stockInput.addEventListener('change', fetchStockDetails);
    manuInput.addEventListener('change', fetchStockDetails);
    qtyInput.addEventListener('input', calculateRowTotal);
  }

  function updateRunningTotal() {
    let subtotal = 0;
    const totals = itemsTableBody.querySelectorAll('.item-total');
    totals.forEach(t => {
      const val = parseFloat(t.value) || 0;
      subtotal += val;
    });

    const running = subtotal * SCREEN_MULTIPLIER;
    runningTotalValue.textContent = `$${running.toFixed(2)}`;
  }

  // Gravar Pedido
  btnSubmitOrder.addEventListener('click', async () => {
    if (!currentCustomer && !custNumInput.value) {
      API.showToast('Um cliente válido deve ser selecionado antes de gravar o pedido (RN-09)', 'error');
      custNumInput.focus();
      return;
    }

    const items = [];
    const rows = itemsTableBody.querySelectorAll('tr');

    rows.forEach(r => {
      const stockNum = parseInt(r.querySelector('.item-stock-num').value, 10);
      const manuCode = r.querySelector('.item-manu-code').value.trim().toUpperCase();
      const quantity = parseInt(r.querySelector('.item-qty').value, 10);

      if (stockNum && manuCode && quantity > 0) {
        items.push({ stockNum, manuCode, quantity });
      }
    });

    if (items.length === 0) {
      API.showToast('Informe pelo menos um item válido com código, fabricante e quantidade (RN-11)', 'error');
      return;
    }

    const payload = {
      customerNum: currentCustomer ? currentCustomer.customerNum : parseInt(custNumInput.value, 10),
      orderDate: orderDateInput.value || null,
      poNum: poNumInput.value.trim() || null,
      shipInstruct: shipInstructInput.value.trim() || null,
      items: items
    };

    try {
      const createdOrder = await API.post('/api/v1/orders', payload);
      orderNumInput.value = createdOrder.orderNum;
      API.showToast(`Order #${createdOrder.orderNum} added with success! (RN-15)`, 'success');
      // RN-18: a fatura é emitida logo após a gravação (d4_orders.4gl:138-139)
      openInvoice(createdOrder.orderNum);
    } catch (e) {}
  });

  // Fatura (invoice): abre a página de fatura do pedido, com visualizar, baixar e imprimir
  function openInvoice(orderNum) {
    const win = window.open(`invoice.html?order=${encodeURIComponent(orderNum)}`, '_blank');
    if (!win) {
      // Bloqueador de pop-up: o operador ainda pode emitir pelo botão Fatura
      API.showToast('O navegador bloqueou a nova aba. Use o botão Fatura para abrir a fatura.', 'warning');
    }
  }

  btnInvoice.addEventListener('click', () => {
    const ordNum = parseInt(orderNumInput.value, 10);
    if (!ordNum) {
      API.showToast('Grave ou consulte um pedido para emitir a fatura', 'warning');
      return;
    }
    openInvoice(ordNum);
  });

  // Find-order (Consultar pedidos do cliente)
  btnFindOrder.addEventListener('click', async () => {
    const custId = parseInt(custNumInput.value, 10);
    if (!custId) {
      API.showToast('Informe o número do cliente para consultar seus pedidos (RN-20)', 'warning');
      custNumInput.focus();
      return;
    }

    try {
      const orders = await API.get(`/api/v1/orders?customerId=${custId}`);
      if (!orders || orders.length === 0) {
        API.showToast('No orders found for this customer', 'warning');
        return;
      }

      ordersListTitle.textContent = `Pedidos do Cliente #${custId} (${orders.length} encontrados)`;
      ordersModalTableBody.innerHTML = '';

      orders.forEach(ord => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td style="font-weight: 700;">#${ord.orderNum}</td>
          <td>${ord.orderDate || '-'}</td>
          <td>${ord.poNum || '-'}</td>
          <td>${ord.shipInstruct || '-'}</td>
          <td>${ord.items ? ord.items.length : 0} item(s)</td>
          <td>$${ord.itemsSubtotal ? parseFloat(ord.itemsSubtotal).toFixed(2) : '0.00'}</td>
          <td style="color: #34d399; font-weight: 600;">$${ord.runningTotalWithTaxAndShipping ? parseFloat(ord.runningTotalWithTaxAndShipping).toFixed(2) : '0.00'}</td>
          <td>
            <button type="button" class="btn btn-sm btn-select-order" data-id="${ord.orderNum}">Visualizar</button>
            <button type="button" class="btn btn-sm btn-invoice-order" data-id="${ord.orderNum}">Fatura</button>
          </td>
        `;
        ordersModalTableBody.appendChild(tr);
      });

      ordersListModal.style.display = 'block';

      ordersModalTableBody.querySelectorAll('.btn-invoice-order').forEach(btn => {
        btn.addEventListener('click', () => openInvoice(btn.getAttribute('data-id')));
      });

      ordersModalTableBody.querySelectorAll('.btn-select-order').forEach(btn => {
        btn.addEventListener('click', async () => {
          const ordId = btn.getAttribute('data-id');
          const details = await API.get(`/api/v1/orders/${ordId}`);
          loadOrderIntoScreen(details);
          ordersListModal.style.display = 'none';
        });
      });
    } catch (e) {}
  });

  function loadOrderIntoScreen(ord) {
    if (!ord) return;
    orderNumInput.value = ord.orderNum;
    orderDateInput.value = ord.orderDate || '';
    poNumInput.value = ord.poNum || '';
    shipInstructInput.value = ord.shipInstruct || '';

    if (ord.customer) {
      populateCustomer(ord.customer);
    }

    itemsTableBody.innerHTML = '';
    if (ord.items && ord.items.length > 0) {
      ord.items.forEach(it => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td style="text-align: center; font-weight: 600;" class="item-num">${it.itemNum}</td>
          <td><input type="number" class="item-stock-num" value="${it.stockNum}" style="width: 100%;"></td>
          <td><input type="text" class="item-manu-code" value="${it.manuCode}" style="width: 100%; text-transform: uppercase;"></td>
          <td><input type="text" class="item-desc" readonly value="${it.description || ''}" style="width: 100%;"></td>
          <td><input type="number" class="item-qty" value="${it.quantity}" style="width: 100%;"></td>
          <td><input type="text" class="item-price" readonly value="${parseFloat(it.unitPrice || 0).toFixed(2)}" style="width: 100%; text-align: right;"></td>
          <td><input type="text" class="item-total" readonly value="${parseFloat(it.totalPrice || 0).toFixed(2)}" style="width: 100%; text-align: right; font-weight: 600;"></td>
          <td style="text-align: center;"><button type="button" class="btn btn-sm btn-danger btn-remove-row">&times;</button></td>
        `;
        itemsTableBody.appendChild(row);
        bindRowEvents(row);
      });
    }
    updateRunningTotal();
  }

  btnCloseOrdersModal.addEventListener('click', () => {
    ordersListModal.style.display = 'none';
  });

  // Stubs: Update-order e Delete-order (RN-25)
  btnUpdateOrder.addEventListener('click', async () => {
    const ordId = orderNumInput.value ? parseInt(orderNumInput.value, 10) : 999;
    try {
      await API.put(`/api/v1/orders/${ordId}`, {});
    } catch (e) {
      // Toast 501 exibido pelo api.js
    }
  });

  btnDeleteOrder.addEventListener('click', async () => {
    const ordId = orderNumInput.value ? parseInt(orderNumInput.value, 10) : 999;
    try {
      await API.delete(`/api/v1/orders/${ordId}`);
    } catch (e) {
      // Toast 501 exibido pelo api.js
    }
  });

  btnAddOrder.addEventListener('click', () => initOrderForm());
  btnClearOrder.addEventListener('click', () => initOrderForm());
});
