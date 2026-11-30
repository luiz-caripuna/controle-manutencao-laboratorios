const LIVE_SERVER_PORTS = ['5500', '5501', '5502'];
const API_BASE =
  !window.location.origin.startsWith('http') || LIVE_SERVER_PORTS.includes(window.location.port)
    ? 'http://localhost:3000/api'
    : `${window.location.origin}/api`;

const state = {
  page: 1,
  limit: 8,
  totalPages: 1,
  nome: '',
  laboratorio_id: '',
  pendente_manutencao: false,
  sort: 'id',
  order: 'desc',
  laboratorios: [],
};

const els = {
  feedback: document.getElementById('feedback-banner'),
  feedbackText: document.getElementById('feedback-text'),
  feedbackClose: document.getElementById('feedback-close'),
  kpiTotalEquipamentos: document.getElementById('kpi-total-equipamentos'),
  kpiOperacionais: document.getElementById('kpi-operacionais'),
  kpiPendentes: document.getElementById('kpi-pendentes'),
  kpiCustoTotal: document.getElementById('kpi-custo-total'),
  totalResultados: document.getElementById('total-resultados'),
  tabelaEquipamentos: document.getElementById('tabela-equipamentos'),
  tabelaRelatorio: document.getElementById('tabela-relatorio'),
  paginacaoInfo: document.getElementById('paginacao-info'),
  btnPrevPage: document.getElementById('btn-prev-page'),
  btnNextPage: document.getElementById('btn-next-page'),
  filtrosForm: document.getElementById('filtros-form'),
  filtroNome: document.getElementById('filtro-nome'),
  filtroLaboratorio: document.getElementById('filtro-laboratorio'),
  filtroOrdenacao: document.getElementById('filtro-ordenacao'),
  filtroPendentes: document.getElementById('filtro-pendentes'),
  btnLimparFiltros: document.getElementById('btn-limpar-filtros'),
  modalEquipamento: document.getElementById('modal-equipamento'),
  modalEquipamentoTitulo: document.getElementById('modal-equipamento-titulo'),
  erroModalEquipamento: document.getElementById('erro-modal-equipamento'),
  formEquipamento: document.getElementById('form-equipamento'),
  equipamentoId: document.getElementById('equipamento-id'),
  equipamentoNome: document.getElementById('equipamento-nome'),
  equipamentoPatrimonio: document.getElementById('equipamento-patrimonio'),
  equipamentoLaboratorio: document.getElementById('equipamento-laboratorio'),
  equipamentoFabricante: document.getElementById('equipamento-fabricante'),
  equipamentoStatus: document.getElementById('equipamento-status'),
  equipamentoRevisao: document.getElementById('equipamento-revisao'),
  equipamentoCusto: document.getElementById('equipamento-custo'),
  equipamentoObservacoes: document.getElementById('equipamento-observacoes'),
  modalLaboratorio: document.getElementById('modal-laboratorio'),
  erroModalLaboratorio: document.getElementById('erro-modal-laboratorio'),
  formLaboratorio: document.getElementById('form-laboratorio'),
  laboratorioNome: document.getElementById('laboratorio-nome'),
  laboratorioBloco: document.getElementById('laboratorio-bloco'),
  laboratorioResponsavel: document.getElementById('laboratorio-responsavel'),
  modalDetalhes: document.getElementById('modal-detalhes'),
  detalhesConteudo: document.getElementById('detalhes-conteudo'),
};

function formatCurrency(value) {
  return Number(value || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function formatDate(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '-';
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderStatusBadge(status) {
  if (status === 'Operacional') {
    return '<span class="badge badge-ok">Operacional</span>';
  }
  if (status === 'Em Manutenção') {
    return '<span class="badge badge-low">Em Manutenção</span>';
  }
  return '<span class="badge badge-danger">Com Defeito</span>';
}

function showFeedback(message, type = 'success') {
  els.feedbackText.textContent = message;
  els.feedback.className = `feedback ${type}`;
}

function hideFeedback() {
  els.feedback.classList.add('hidden');
}

function showModalError(el, message) {
  el.textContent = message;
  el.classList.remove('hidden');
}

function clearModalError(el) {
  el.textContent = '';
  el.classList.add('hidden');
}

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.erro || `Erro HTTP ${response.status}`);
  }
  return data;
}

async function carregarLaboratorios() {
  const laboratorios = await apiRequest('/laboratorios');
  state.laboratorios = laboratorios;

  const currentFilter = els.filtroLaboratorio.value;
  els.filtroLaboratorio.innerHTML = '<option value="">Todos os laboratórios</option>';
  els.equipamentoLaboratorio.innerHTML = '<option value="">Selecione...</option>';

  laboratorios.forEach((lab) => {
    const optFilter = document.createElement('option');
    optFilter.value = String(lab.id);
    optFilter.textContent = lab.nome;
    els.filtroLaboratorio.appendChild(optFilter);

    const optForm = document.createElement('option');
    optForm.value = String(lab.id);
    optForm.textContent = `${lab.nome} (${lab.bloco})`;
    els.equipamentoLaboratorio.appendChild(optForm);
  });

  if (currentFilter) {
    els.filtroLaboratorio.value = currentFilter;
  }
}

async function carregarRelatorio() {
  const relatorio = await apiRequest('/relatorios/laboratorios');
  const resumo = relatorio.resumo || {};

  els.kpiTotalEquipamentos.textContent = String(resumo.total_equipamentos ?? 0);
  els.kpiOperacionais.textContent = String(resumo.operacionais ?? 0);
  els.kpiPendentes.textContent = String(resumo.pendentes_manutencao ?? 0);
  els.kpiCustoTotal.textContent = formatCurrency(resumo.custo_total_manutencao);

  if (!relatorio.laboratorios || relatorio.laboratorios.length === 0) {
    els.tabelaRelatorio.innerHTML =
      '<tr><td colspan="7" class="empty-cell">Nenhum laboratório cadastrado.</td></tr>';
    return;
  }

  els.tabelaRelatorio.innerHTML = relatorio.laboratorios
    .map(
      (lab) => `
      <tr>
        <td><strong>${escapeHtml(lab.nome)}</strong></td>
        <td>${escapeHtml(lab.bloco)}</td>
        <td class="num">${lab.total_equipamentos}</td>
        <td class="num">${lab.operacionais}</td>
        <td class="num">${lab.em_manutencao}</td>
        <td class="num">${lab.com_defeito}</td>
        <td class="num">${formatCurrency(lab.custo_total_manutencao)}</td>
      </tr>`
    )
    .join('');
}

async function carregarEquipamentos() {
  const params = new URLSearchParams({
    page: String(state.page),
    limit: String(state.limit),
    sort: state.sort,
    order: state.order,
  });

  if (state.nome) params.set('nome', state.nome);
  if (state.laboratorio_id) params.set('laboratorio_id', state.laboratorio_id);
  if (state.pendente_manutencao) params.set('pendente_manutencao', 'true');

  const resultado = await apiRequest(`/equipamentos?${params.toString()}`);
  const equipamentos = resultado.data || [];
  const pagination = resultado.pagination || { page: 1, totalPages: 1, total: 0 };

  state.page = pagination.page;
  state.totalPages = pagination.totalPages;

  els.totalResultados.textContent = `${pagination.total} registro(s) encontrado(s)`;
  els.paginacaoInfo.textContent = `Página ${pagination.page} de ${pagination.totalPages}`;
  els.btnPrevPage.disabled = pagination.page <= 1;
  els.btnNextPage.disabled = pagination.page >= pagination.totalPages;

  if (equipamentos.length === 0) {
    els.tabelaEquipamentos.innerHTML =
      '<tr><td colspan="8" class="empty-cell">Nenhum equipamento encontrado para os filtros atuais.</td></tr>';
    return;
  }

  els.tabelaEquipamentos.innerHTML = equipamentos
    .map(
      (eq) => `
        <tr>
          <td><code>${escapeHtml(eq.patrimonio)}</code></td>
          <td><strong>${escapeHtml(eq.nome)}</strong></td>
          <td>${escapeHtml(eq.laboratorio_nome)}</td>
          <td>${escapeHtml(eq.fabricante)}</td>
          <td>${formatDate(eq.proxima_revisao)}</td>
          <td class="num">${formatCurrency(eq.custo_manutencao)}</td>
          <td>${renderStatusBadge(eq.status)}</td>
          <td>
            <div class="row-actions">
              <button class="btn btn-secondary btn-sm" type="button" data-action="detalhes" data-id="${eq.id}">Detalhes</button>
              <button class="btn btn-secondary btn-sm" type="button" data-action="editar" data-id="${eq.id}">Editar</button>
              <button class="btn btn-danger btn-sm" type="button" data-action="excluir" data-id="${eq.id}" data-nome="${escapeHtml(eq.nome)}">Excluir</button>
            </div>
          </td>
        </tr>`
    )
    .join('');
}

async function atualizarTudo() {
  await Promise.all([carregarEquipamentos(), carregarRelatorio()]);
}

function abrirModalEquipamento(equipamento = null) {
  els.formEquipamento.reset();
  clearModalError(els.erroModalEquipamento);
  if (equipamento) {
    els.modalEquipamentoTitulo.textContent = `Editar Equipamento #${equipamento.id}`;
    els.equipamentoId.value = String(equipamento.id);
    els.equipamentoNome.value = equipamento.nome;
    els.equipamentoPatrimonio.value = equipamento.patrimonio;
    els.equipamentoLaboratorio.value = String(equipamento.laboratorio_id);
    els.equipamentoFabricante.value = equipamento.fabricante;
    els.equipamentoStatus.value = equipamento.status;
    els.equipamentoRevisao.value = equipamento.proxima_revisao;
    els.equipamentoCusto.value = String(equipamento.custo_manutencao);
    els.equipamentoObservacoes.value = equipamento.observacoes || '';
  } else {
    els.modalEquipamentoTitulo.textContent = 'Novo Equipamento';
    els.equipamentoId.value = '';
    els.equipamentoStatus.value = 'Operacional';
    els.equipamentoCusto.value = '0';
  }
  els.modalEquipamento.classList.remove('hidden');
}

function fecharModalEquipamento() {
  clearModalError(els.erroModalEquipamento);
  els.modalEquipamento.classList.add('hidden');
}

async function abrirDetalhes(id) {
  try {
    const eq = await apiRequest(`/equipamentos/${id}`);
    els.detalhesConteudo.innerHTML = `
      <div class="detail-row"><span>ID</span><strong>#${eq.id}</strong></div>
      <div class="detail-row"><span>Equipamento</span><strong>${escapeHtml(eq.nome)}</strong></div>
      <div class="detail-row"><span>Patrimônio</span><strong>${escapeHtml(eq.patrimonio)}</strong></div>
      <div class="detail-row"><span>Laboratório</span><strong>${escapeHtml(eq.laboratorio_nome)} (${escapeHtml(eq.laboratorio_bloco)})</strong></div>
      <div class="detail-row"><span>Responsável</span><strong>${escapeHtml(eq.laboratorio_responsavel)}</strong></div>
      <div class="detail-row"><span>Fabricante</span><strong>${escapeHtml(eq.fabricante)}</strong></div>
      <div class="detail-row"><span>Status</span><strong>${escapeHtml(eq.status)}</strong></div>
      <div class="detail-row"><span>Próxima Revisão</span><strong>${formatDate(eq.proxima_revisao)}</strong></div>
      <div class="detail-row"><span>Custo Acumulado</span><strong>${formatCurrency(eq.custo_manutencao)}</strong></div>
      <div class="detail-row"><span>Observações</span><strong>${escapeHtml(eq.observacoes || 'Sem observações')}</strong></div>
      <div class="detail-row"><span>Atualizado em</span><strong>${escapeHtml(eq.atualizado_em)}</strong></div>
    `;
    els.modalDetalhes.classList.remove('hidden');
  } catch (err) {
    showFeedback(err.message, 'error');
  }
}

async function excluirEquipamento(id, nome) {
  if (!window.confirm(`Deseja realmente excluir o equipamento "${nome}"?`)) {
    return;
  }

  try {
    const res = await apiRequest(`/equipamentos/${id}`, { method: 'DELETE' });
    showFeedback(res.mensagem || 'Equipamento excluído com sucesso.', 'success');
    if (els.tabelaEquipamentos.querySelectorAll('tr').length === 1 && state.page > 1) {
      state.page -= 1;
    }
    await atualizarTudo();
  } catch (err) {
    showFeedback(err.message, 'error');
  }
}

els.feedbackClose.addEventListener('click', hideFeedback);

els.filtrosForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const [sort, order] = els.filtroOrdenacao.value.split(':');
  state.nome = els.filtroNome.value.trim();
  state.laboratorio_id = els.filtroLaboratorio.value;
  state.pendente_manutencao = els.filtroPendentes.checked;
  state.sort = sort;
  state.order = order;
  state.page = 1;

  try {
    await carregarEquipamentos();
  } catch (err) {
    showFeedback(err.message, 'error');
  }
});

els.btnLimparFiltros.addEventListener('click', async () => {
  els.filtroNome.value = '';
  els.filtroLaboratorio.value = '';
  els.filtroOrdenacao.value = 'id:desc';
  els.filtroPendentes.checked = false;

  state.nome = '';
  state.laboratorio_id = '';
  state.pendente_manutencao = false;
  state.sort = 'id';
  state.order = 'desc';
  state.page = 1;

  try {
    await carregarEquipamentos();
  } catch (err) {
    showFeedback(err.message, 'error');
  }
});

els.btnPrevPage.addEventListener('click', async () => {
  if (state.page <= 1) return;
  state.page -= 1;
  try {
    await carregarEquipamentos();
  } catch (err) {
    showFeedback(err.message, 'error');
  }
});

els.btnNextPage.addEventListener('click', async () => {
  if (state.page >= state.totalPages) return;
  state.page += 1;
  try {
    await carregarEquipamentos();
  } catch (err) {
    showFeedback(err.message, 'error');
  }
});

document.getElementById('btn-novo-equipamento').addEventListener('click', () => abrirModalEquipamento());
document.getElementById('fechar-modal-equipamento').addEventListener('click', fecharModalEquipamento);
document.getElementById('cancelar-modal-equipamento').addEventListener('click', fecharModalEquipamento);

document.getElementById('btn-novo-laboratorio').addEventListener('click', () => {
  els.formLaboratorio.reset();
  clearModalError(els.erroModalLaboratorio);
  els.modalLaboratorio.classList.remove('hidden');
});
document.getElementById('fechar-modal-laboratorio').addEventListener('click', () => {
  clearModalError(els.erroModalLaboratorio);
  els.modalLaboratorio.classList.add('hidden');
});
document.getElementById('cancelar-modal-laboratorio').addEventListener('click', () => {
  clearModalError(els.erroModalLaboratorio);
  els.modalLaboratorio.classList.add('hidden');
});

document.getElementById('fechar-modal-detalhes').addEventListener('click', () => {
  els.modalDetalhes.classList.add('hidden');
});
document.getElementById('btn-fechar-detalhes').addEventListener('click', () => {
  els.modalDetalhes.classList.add('hidden');
});

els.formEquipamento.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearModalError(els.erroModalEquipamento);

  const id = els.equipamentoId.value;
  const payload = {
    nome: els.equipamentoNome.value.trim(),
    patrimonio: els.equipamentoPatrimonio.value.trim(),
    laboratorio_id: els.equipamentoLaboratorio.value ? Number(els.equipamentoLaboratorio.value) : '',
    fabricante: els.equipamentoFabricante.value.trim(),
    status: els.equipamentoStatus.value,
    proxima_revisao: els.equipamentoRevisao.value,
    custo_manutencao: els.equipamentoCusto.value === '' ? '' : Number(els.equipamentoCusto.value),
    observacoes: els.equipamentoObservacoes.value.trim(),
  };

  try {
    if (id) {
      await apiRequest(`/equipamentos/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      showFeedback('Equipamento atualizado com sucesso!', 'success');
    } else {
      await apiRequest('/equipamentos', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      state.page = 1;
      showFeedback('Equipamento cadastrado com sucesso!', 'success');
    }
    fecharModalEquipamento();
    await atualizarTudo();
  } catch (err) {
    showModalError(els.erroModalEquipamento, err.message);
    showFeedback(err.message, 'error');
  }
});

els.formLaboratorio.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearModalError(els.erroModalLaboratorio);
  const payload = {
    nome: els.laboratorioNome.value.trim(),
    bloco: els.laboratorioBloco.value.trim(),
    responsavel: els.laboratorioResponsavel.value.trim(),
  };

  try {
    const criado = await apiRequest('/laboratorios', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    clearModalError(els.erroModalLaboratorio);
    els.modalLaboratorio.classList.add('hidden');
    showFeedback(`Laboratório "${criado.nome}" cadastrado com sucesso!`, 'success');
    await carregarLaboratorios();
    await carregarRelatorio();
  } catch (err) {
    showModalError(els.erroModalLaboratorio, err.message);
    showFeedback(err.message, 'error');
  }
});

els.tabelaEquipamentos.addEventListener('click', async (event) => {
  const btn = event.target.closest('button[data-action]');
  if (!btn) return;

  const { action, id, nome } = btn.dataset;
  if (action === 'detalhes') {
    await abrirDetalhes(id);
  } else if (action === 'editar') {
    try {
      const eq = await apiRequest(`/equipamentos/${id}`);
      abrirModalEquipamento(eq);
    } catch (err) {
      showFeedback(err.message, 'error');
    }
  } else if (action === 'excluir') {
    await excluirEquipamento(id, nome);
  }
});

async function init() {
  try {
    await carregarLaboratorios();
    await atualizarTudo();
  } catch (err) {
    showFeedback(`Erro ao carregar dados iniciais: ${err.message}`, 'error');
  }
}

init();
