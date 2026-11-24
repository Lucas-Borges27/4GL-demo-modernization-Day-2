/**
 * Cliente API centralizado e utilitários de notificação.
 */
const API = {
  async request(url, options = {}) {
    const defaultHeaders = {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    };

    options.headers = { ...defaultHeaders, ...options.headers };

    try {
      const response = await fetch(url, options);

      if (response.status === 204) {
        return null;
      }

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        // RFC 9457 Problem Details
        const errorDetail = data?.detail || data?.title || 'Erro na requisição (' + response.status + ')';
        let fullMessage = errorDetail;
        
        if (data?.fieldErrors) {
          const fieldMsg = Object.entries(data.fieldErrors)
            .map(([field, msg]) => `${field}: ${msg}`)
            .join('\n');
          fullMessage += '\n' + fieldMsg;
        }

        if (response.status === 501) {
          fullMessage = data?.detail || 'This option has not been implemented';
        }

        throw new Error(fullMessage);
      }

      return data;
    } catch (err) {
      API.showToast(err.message || 'Falha de comunicação com o servidor', 'error');
      throw err;
    }
  },

  get(url) {
    return this.request(url, { method: 'GET' });
  },

  post(url, body) {
    return this.request(url, { method: 'POST', body: JSON.stringify(body) });
  },

  put(url, body) {
    return this.request(url, { method: 'PUT', body: JSON.stringify(body) });
  },

  delete(url) {
    return this.request(url, { method: 'DELETE' });
  },

  showToast(message, type = 'info') {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${message.replace(/\n/g, '<br>')}</span>`;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.4s';
      setTimeout(() => toast.remove(), 400);
    }, 4000);
  }
};
