/**
 * Utilitário compartilhado das telas de relatório e fatura.
 * Substitui as opções tela, arquivo e impressora do 4GL (print_option "s", "f", "p"):
 *   - Visualizar: mostra o relatório na página (tela)
 *   - Baixar: salva o arquivo .out (texto) ou .pdf (arquivo)
 *   - Imprimir: usa a impressão do navegador (impressora)
 * Origem: d4_report.4gl:244-264 (update_options), d4_report.4gl:66-81, d4_orders.4gl:364-375
 */
const Reports = {
  /** Lê a mensagem de erro RFC 9457 de uma resposta que não é 2xx. */
  async errorMessage(response) {
    const data = await response.json().catch(() => null);
    if (response.status === 501) {
      return data?.detail || 'This option has not been implemented';
    }
    return data?.detail || data?.title || 'Erro na requisição (' + response.status + ')';
  },

  /** Monta a URL do relatório com os parâmetros informados, ignorando vazios. */
  buildUrl(path, params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined && String(value).trim() !== '') {
        query.set(key, String(value).trim());
      }
    });
    const qs = query.toString();
    return qs ? `${path}?${qs}` : path;
  },

  /** Visualizar: busca o relatório em texto e mostra na área de saída. */
  async view(url, output) {
    try {
      // Sem cabeçalho Accept restritivo: erros chegam como RFC 9457 (JSON) e precisam ser lidos
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(await Reports.errorMessage(response));
      }
      const text = await response.text();
      output.textContent = text.trim() === '' ? 'Nenhum registro encontrado.' : text.replace(/\f/g, '\n\u2500\u2500\u2500\u2500 nova página \u2500\u2500\u2500\u2500\n');
      output.classList.remove('hidden');
      return true;
    } catch (err) {
      API.showToast(err.message || 'Falha de comunicação com o servidor', 'error');
      return false;
    }
  },

  /** Baixar: salva o arquivo gerado pelo servidor (.out ou .pdf). */
  async download(url) {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(await Reports.errorMessage(response));
      }
      const disposition = response.headers.get('Content-Disposition') || '';
      const match = /filename="?([^";]+)"?/i.exec(disposition);
      const filename = match ? match[1] : 'relatorio';
      const blob = await response.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(link.href);
      API.showToast(`Arquivo ${filename} gerado`, 'success');
    } catch (err) {
      API.showToast(err.message || 'Falha de comunicação com o servidor', 'error');
    }
  },

  /** Imprimir: impressão do navegador. Só imprime depois de visualizar o relatório. */
  print(output) {
    if (output.classList.contains('hidden') || !output.textContent.trim()) {
      API.showToast('Visualize o relatório antes de imprimir', 'warning');
      return;
    }
    window.print();
  },

  /** Liga os botões Visualizar, Baixar .out, Baixar PDF e Imprimir a uma função que devolve a URL base. */
  bind({ urlFor, output, btnView, btnDownloadTxt, btnDownloadPdf, btnPrint, validate }) {
    const ready = () => (validate ? validate() : true);
    btnView.addEventListener('click', () => {
      if (ready()) Reports.view(urlFor('txt'), output);
    });
    btnDownloadTxt.addEventListener('click', () => {
      if (ready()) Reports.download(urlFor('txt', true));
    });
    btnDownloadPdf.addEventListener('click', () => {
      if (ready()) Reports.download(urlFor('pdf', true));
    });
    btnPrint.addEventListener('click', async () => {
      if (!ready()) return;
      // Garante que o conteúdo impresso é o do filtro atual
      if (await Reports.view(urlFor('txt'), output)) Reports.print(output);
    });
  }
};
