import {
  buildReportCSV,
  state,
  validateAndSaveIncident
} from '../store.js';
import { buildDesignOptions, renderApp } from '../ui.js';

const rootEl = document.getElementById('root');
const toastEl = document.getElementById('toast');
let toastTimer = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 4200);
}

function navigate(nextScreen) {
  state.screen = nextScreen;
  if (nextScreen === 'reports') {
    state.filters.person = state.filters.person || 'Ana Torres';
    state.filters.status = '';
    state.mode = 'individual';
  }
  if (nextScreen === 'dashboard') {
    state.filters.person = '';
    state.filters.status = '';
  }
  renderApp(rootEl);
  window.scrollTo(0, 0);
}

function handleApplyFilters() {
  const start = document.getElementById('start')?.value || '';
  const end = document.getElementById('end')?.value || '';
  const person = document.getElementById('person')?.value || '';
  const status = document.getElementById('status')?.value || '';

  if (start && end && start > end) {
    showToast('La fecha inicial no puede ser posterior a la final.');
    return;
  }

  state.filters = { start, end, person, status };
  renderApp(rootEl);
}

function handleOpenForm(id = null) {
  state.editId = id;
  state.screen = 'form';
  renderApp(rootEl);
  window.scrollTo(0, 0);
}

function handleSwitchReport(nextMode) {
  state.mode = nextMode;
  state.filters.person = nextMode === 'individual' ? 'Ana Torres' : '';
  state.filters.status = '';
  renderApp(rootEl);
}

function handleExportCSV() {
  const csv = buildReportCSV();
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'reporte-incidencias.csv';
  link.click();
  URL.revokeObjectURL(url);
  showToast('CSV generado con los registros del reporte seleccionado.');
}

rootEl.addEventListener('click', (event) => {
  const navBtn = event.target.closest('[data-nav]');
  if (navBtn) {
    navigate(navBtn.dataset.nav);
    return;
  }

  const actionBtn = event.target.closest('[data-action]');
  if (!actionBtn) return;

  const { action, id, mode } = actionBtn.dataset;
  if (action === 'apply-filters') handleApplyFilters();
  if (action === 'open-form') handleOpenForm(null);
  if (action === 'edit-incident') handleOpenForm(Number(id));
  if (action === 'switch-report') handleSwitchReport(mode);
  if (action === 'export-csv') handleExportCSV();
});

rootEl.addEventListener('change', (event) => {
  if (event.target.id === 'f-person') {
    const designSelect = document.getElementById('f-design');
    if (designSelect) {
      designSelect.innerHTML = buildDesignOptions(event.target.value, '');
    }
  }
});

rootEl.addEventListener('submit', (event) => {
  if (event.target.id !== 'incidentForm') return;
  event.preventDefault();

  const result = validateAndSaveIncident({
    person: document.getElementById('f-person')?.value || '',
    design: document.getElementById('f-design')?.value || '',
    title: document.getElementById('f-title')?.value.trim() || '',
    description: document.getElementById('f-description')?.value.trim() || '',
    status: document.getElementById('f-status')?.value || 'Abierta',
    priority: document.getElementById('f-priority')?.value || 'Media',
    deadline: document.getElementById('f-deadline')?.value || '',
    action: document.getElementById('f-action')?.value.trim() || '',
    comment: document.getElementById('f-comment')?.value.trim() || '',
    confirmed: Boolean(document.getElementById('f-confirm')?.checked)
  });

  if (result.error) {
    const errEl = document.getElementById('formError');
    if (errEl) {
      errEl.textContent = result.error;
      errEl.hidden = false;
      errEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    return;
  }

  // Limpiar TODOS los filtros (incluidas las fechas) para que la
  // incidencia recién guardada aparezca en la lista.
  state.filters.start = '';
  state.filters.end = '';
  state.filters.person = '';
  state.filters.status = '';
  state.screen = 'incidents';
  renderApp(rootEl);
  window.scrollTo(0, 0);
  showToast('Incidencia guardada y trazabilidad actualizada.');
});

renderApp(rootEl);