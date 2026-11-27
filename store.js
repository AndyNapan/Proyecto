import { ASSIGNED, PROJECTS, createInitialIncidents } from './catalog.js';

export function todayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function formatDate(iso) {
  return iso ? iso.split('-').reverse().join('/') : '—';
}

export function formatCode(id) {
  return 'INC-' + String(id).padStart(3, '0');
}

export const state = {
  screen: 'login',
  mode: 'individual',
  editId: null,
  filters: {
    start: '2026-10-01',
    end: '2026-10-29',
    person: '',
    status: ''
  },
  incidents: createInitialIncidents()
};

export function getFilteredIncidents() {
  const { start, end, person, status } = state.filters;
  return state.incidents.filter(
    (item) =>
      (!start || item.date >= start) &&
      (!end || item.date <= end) &&
      (!person || item.person === person) &&
      (!status || item.status === status)
  );
}

export function getSummary(list) {
  return {
    total: list.length,
    open: list.filter((i) => i.status === 'Abierta').length,
    process: list.filter((i) => i.status === 'En proceso').length,
    closed: list.filter((i) => i.status === 'Cerrada').length,
    pending: list.filter((i) => i.status !== 'Cerrada').length,
    high: list.filter((i) => i.status !== 'Cerrada' && i.priority === 'Alta').length
  };
}

export function validateAndSaveIncident({
  person,
  design,
  title,
  description,
  status,
  priority,
  deadline,
  action,
  comment,
  confirmed
}) {
  const existing = state.editId
    ? state.incidents.find((item) => item.id === state.editId)
    : null;

  if (!person || !design || !title || !description) {
    return { error: 'Completa los campos obligatorios: consultor, diseño, título y descripción.' };
  }
  if (!ASSIGNED[person]?.includes(design)) {
    return { error: 'El diseño debe estar asignado al consultor seleccionado.' };
  }
  if (status === 'Cerrada' && !action) {
    return { error: 'Para cerrar la incidencia debes registrar la acción correctiva y confirmar su revisión al guardar.' };
  }
  if (existing && existing.status === 'Abierta' && status === 'Cerrada') {
    return { error: 'Primero debes pasar la incidencia al estado En proceso.' };
  }
  if (status === 'Cerrada' && !confirmed) {
    return { error: 'Confirma que revisaste y validaste la corrección antes de cerrar.' };
  }
  if (existing && existing.status === 'Cerrada' && status === 'Abierta') {
    return { error: 'Una incidencia cerrada solo puede reabrirse como En proceso.' };
  }
  if (existing && existing.status === 'En proceso' && status === 'Abierta') {
    return { error: 'La incidencia en proceso debe mantenerse en proceso o pasar a Cerrada.' };
  }
  if (existing && existing.status === 'Cerrada' && status !== 'Cerrada' && !comment) {
    return { error: 'Registra un comentario para justificar la reapertura.' };
  }

  const eventText =
    comment ||
    (existing
      ? existing.status !== status
        ? `Estado actualizado: ${status}`
        : 'Registro actualizado'
      : 'Incidencia registrada');

  const history = [
    ...(existing ? existing.history : []),
    {
      date: todayISO(),
      text: eventText,
      author: 'Analista de Contenidos'
    }
  ];

  const nextRecord = {
    id: existing?.id || Math.max(0, ...state.incidents.map((i) => i.id)) + 1,
    person,
    design,
    title,
    description,
    status,
    priority,
    deadline,
    action,
    date: existing?.date || todayISO(),
    history
  };

  state.incidents = existing
    ? state.incidents.map((item) => (item.id === state.editId ? nextRecord : item))
    : [...state.incidents, nextRecord];

  return { ok: true };
}

export function buildReportCSV() {
  const rows = getFilteredIncidents();
  const lines = [
    ['Código', 'Consultor', 'Diseño', 'Título', 'Prioridad', 'Estado', 'Fecha de registro'],
    ...rows.map((item) => [
      formatCode(item.id),
      item.person,
      PROJECTS[item.design] || item.design,
      item.title,
      item.priority,
      item.status,
      formatDate(item.date)
    ])
  ];

  return (
    '\ufeff' +
    lines
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\r\n')
  );
}