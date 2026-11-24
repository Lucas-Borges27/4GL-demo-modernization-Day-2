document.addEventListener('DOMContentLoaded', () => {
  // Elementos do DOM
  const form = document.getElementById('customerForm');
  const customerNumInput = document.getElementById('customerNum');
  const fnameInput = document.getElementById('fname');
  const lnameInput = document.getElementById('lname');
  const companyInput = document.getElementById('company');
  const address1Input = document.getElementById('address1');
  const address2Input = document.getElementById('address2');
  const cityInput = document.getElementById('city');
  const stateSelect = document.getElementById('state');
  const zipcodeInput = document.getElementById('zipcode');
  const phoneInput = document.getElementById('phone');

  const btnOneAdd = document.getElementById('btnOneAdd');
  const btnManyAdd = document.getElementById('btnManyAdd');
  const btnFindCust = document.getElementById('btnFindCust');
  const btnUpdateCust = document.getElementById('btnUpdateCust');
  const btnDeleteCust = document.getElementById('btnDeleteCust');
  const btnClearForm = document.getElementById('btnClearForm');
  const btnSave = document.getElementById('btnSave');
  const btnCancel = document.getElementById('btnCancel');

  const browseBar = document.getElementById('browseBar');
  const browseStatus = document.getElementById('browseStatus');
  const btnFirst = document.getElementById('btnFirst');
  const btnPrevious = document.getElementById('btnPrevious');
  const btnNext = document.getElementById('btnNext');
  const btnLast = document.getElementById('btnLast');
  const btnSelect = document.getElementById('btnSelect');
  const btnQuitBrowse = document.getElementById('btnQuitBrowse');
  const manyAddIndicator = document.getElementById('manyAddIndicator');

  // Estado da tela
  let currentMode = 'ADD'; // 'ADD', 'MANY_ADD', 'EDIT', 'SEARCH'
  let searchResults = [];
  let currentIndex = -1;
  let selectedCustomer = null;

  // Carga inicial de estados
  loadStates();

  async function loadStates() {
    try {
      const states = await API.get('/api/v1/states');
      stateSelect.innerHTML = '<option value="">Selecione o estado...</option>';
      states.forEach(st => {
        const opt = document.createElement('option');
        opt.value = st.code;
        opt.textContent = `${st.code} - ${st.sname || ''}`;
        stateSelect.appendChild(opt);
      });
    } catch (e) {
      console.error('Falha ao carregar estados', e);
    }
  }

  function clearFields() {
    customerNumInput.value = '';
    fnameInput.value = '';
    lnameInput.value = '';
    companyInput.value = '';
    address1Input.value = '';
    address2Input.value = '';
    cityInput.value = '';
    stateSelect.value = '';
    zipcodeInput.value = '';
    phoneInput.value = '';
    selectedCustomer = null;
    btnUpdateCust.disabled = true;
    btnDeleteCust.disabled = true;
  }

  function setCustomerData(cust) {
    if (!cust) return;
    customerNumInput.value = cust.customerNum || '';
    fnameInput.value = cust.fname || '';
    lnameInput.value = cust.lname || '';
    companyInput.value = cust.company || '';
    address1Input.value = cust.address1 || '';
    address2Input.value = cust.address2 || '';
    cityInput.value = cust.city || '';
    stateSelect.value = cust.state || '';
    zipcodeInput.value = cust.zipcode || '';
    phoneInput.value = cust.phone || '';
  }

  function getFormData() {
    return {
      fname: fnameInput.value.trim() || null,
      lname: lnameInput.value.trim() || null,
      company: companyInput.value.trim() || null,
      address1: address1Input.value.trim() || null,
      address2: address2Input.value.trim() || null,
      city: cityInput.value.trim() || null,
      state: stateSelect.value ? stateSelect.value.trim().toUpperCase() : null,
      zipcode: zipcodeInput.value.trim() || null,
      phone: phoneInput.value.trim() || null
    };
  }

  // One-add
  btnOneAdd.addEventListener('click', () => {
    currentMode = 'ADD';
    manyAddIndicator.style.display = 'none';
    browseBar.style.display = 'none';
    clearFields();
    btnSave.style.display = 'inline-flex';
    btnSave.textContent = 'Salvar Cliente (One-add)';
    fnameInput.focus();
  });

  // Many-add
  btnManyAdd.addEventListener('click', () => {
    currentMode = 'MANY_ADD';
    manyAddIndicator.style.display = 'inline';
    browseBar.style.display = 'none';
    clearFields();
    btnSave.style.display = 'inline-flex';
    btnSave.textContent = 'Salvar e Próximo (Many-add)';
    fnameInput.focus();
  });

  // Find-cust
  btnFindCust.addEventListener('click', async () => {
    const data = getFormData();
    const params = new URLSearchParams();
    if (data.fname) params.append('fname', data.fname);
    if (data.lname) params.append('lname', data.lname);
    if (data.company) params.append('company', data.company);
    if (data.city) params.append('city', data.city);
    if (data.state) params.append('state', data.state);
    if (data.zipcode) params.append('zipcode', data.zipcode);
    if (data.phone) params.append('phone', data.phone);

    try {
      searchResults = await API.get(`/api/v1/customers?${params.toString()}`);
      if (!searchResults || searchResults.length === 0) {
        API.showToast('No customer satisfies query', 'warning');
        browseBar.style.display = 'none';
        clearFields();
        return;
      }

      currentIndex = 0;
      browseBar.style.display = 'block';
      updateBrowseDisplay();
      API.showToast(`${searchResults.length} cliente(s) encontrado(s)`, 'info');
    } catch (e) {
      console.error(e);
    }
  });

  function updateBrowseDisplay() {
    if (currentIndex >= 0 && currentIndex < searchResults.length) {
      const cust = searchResults[currentIndex];
      setCustomerData(cust);
      browseStatus.textContent = `Cliente ${currentIndex + 1} de ${searchResults.length} (ID: ${cust.customerNum})`;
      btnFirst.disabled = (currentIndex === 0);
      btnPrevious.disabled = (currentIndex === 0);
      btnNext.disabled = (currentIndex === searchResults.length - 1);
      btnLast.disabled = (currentIndex === searchResults.length - 1);
    }
  }

  btnFirst.addEventListener('click', () => { currentIndex = 0; updateBrowseDisplay(); });
  btnPrevious.addEventListener('click', () => { if (currentIndex > 0) currentIndex--; updateBrowseDisplay(); });
  btnNext.addEventListener('click', () => { if (currentIndex < searchResults.length - 1) currentIndex++; updateBrowseDisplay(); });
  btnLast.addEventListener('click', () => { currentIndex = searchResults.length - 1; updateBrowseDisplay(); });

  btnSelect.addEventListener('click', () => {
    if (currentIndex >= 0 && currentIndex < searchResults.length) {
      selectedCustomer = searchResults[currentIndex];
      setCustomerData(selectedCustomer);
      browseBar.style.display = 'none';
      btnUpdateCust.disabled = false;
      btnDeleteCust.disabled = false;
      btnSave.textContent = 'Salvar Alterações (Update-cust)';
      currentMode = 'EDIT';
      API.showToast(`Cliente #${selectedCustomer.customerNum} selecionado`, 'success');
    }
  });

  btnQuitBrowse.addEventListener('click', () => {
    browseBar.style.display = 'none';
    clearFields();
    API.showToast('No selection made', 'info');
  });

  // Update-cust
  btnUpdateCust.addEventListener('click', async () => {
    if (!selectedCustomer) {
      API.showToast('No customer has been selected; use the Find-cust option', 'error');
      return;
    }
    await saveCustomer();
  });

  // Delete-cust
  btnDeleteCust.addEventListener('click', async () => {
    if (!selectedCustomer) {
      API.showToast('No customer has been selected; use the Find-cust option', 'error');
      return;
    }

    // Regra RN-08: confirmação
    const confirmed = confirm(`Are you sure you want to delete this customer row? (#${selectedCustomer.customerNum} - ${selectedCustomer.fname || ''} ${selectedCustomer.lname})`);
    if (!confirmed) {
      API.showToast('Deletion aborted', 'warning');
      return;
    }

    try {
      await API.delete(`/api/v1/customers/${selectedCustomer.customerNum}`);
      API.showToast('Customer entry deleted', 'success');
      clearFields();
    } catch (e) {
      // Erro RN-07 tratado via RFC 9457
    }
  });

  // RN-04 / Update-cust: equivalente ao F2/ESC do 4GL.
  // Em modo EDIT restaura os valores originais; nos modos de inclusão descarta o que foi digitado.
  btnCancel.addEventListener('click', () => {
    if (currentMode === 'EDIT' && selectedCustomer) {
      setCustomerData(selectedCustomer);
      API.showToast('Update aborted', 'warning');
      return;
    }
    clearFields();
    if (currentMode === 'MANY_ADD') {
      // Cancelar encerra o laço de inclusão contínua (WHILE do Many-add)
      currentMode = 'ADD';
      manyAddIndicator.style.display = 'none';
      btnSave.textContent = 'Salvar Cliente';
    }
    API.showToast('Customer input aborted', 'warning');
  });

  btnClearForm.addEventListener('click', () => {
    clearFields();
    browseBar.style.display = 'none';
    manyAddIndicator.style.display = 'none';
    currentMode = 'ADD';
    btnSave.textContent = 'Salvar Cliente';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveCustomer();
  });

  async function saveCustomer() {
    const payload = getFormData();
    if (!payload.lname) {
      API.showToast('Last name is required', 'error');
      lnameInput.focus();
      return;
    }

    try {
      if (currentMode === 'EDIT' && selectedCustomer) {
        const updated = await API.put(`/api/v1/customers/${selectedCustomer.customerNum}`, payload);
        API.showToast('Customer data modified', 'success');
        selectedCustomer = updated;
        setCustomerData(updated);
      } else {
        const created = await API.post('/api/v1/customers', payload);
        API.showToast('Customer data entered', 'success');
        
        if (currentMode === 'MANY_ADD') {
          clearFields();
          fnameInput.focus();
        } else {
          selectedCustomer = created;
          setCustomerData(created);
          btnUpdateCust.disabled = false;
          btnDeleteCust.disabled = false;
        }
      }
    } catch (err) {
      console.error(err);
    }
  }
});
