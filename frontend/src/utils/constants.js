export const STATUS_OPTIONS = [
  { label: 'Working on it', value: 'Working on it', color: '#fdab3d' },
  { label: 'Done', value: 'Done', color: '#00c875' },
  { label: 'Stuck', value: 'Stuck', color: '#df2f4a' },
  { label: 'Pending', value: 'Pending', color: '#579bfc' },
  { label: 'Review', value: 'Review', color: '#a25ddc' },
  { label: '', value: '', color: '#c4c4c4', displayLabel: 'Empty' },
];

export const PRIORITY_OPTIONS = [
  { label: 'Critical', value: 'Critical', color: '#333333' },
  { label: 'High', value: 'High', color: '#401694' },
  { label: 'Medium', value: 'Medium', color: '#5559df' },
  { label: 'Low', value: 'Low', color: '#579bfc' },
  { label: '', value: '', color: '#c4c4c4', displayLabel: 'Empty' },
];

export const GROUP_COLORS = [
  '#579bfc',
  '#a25ddc',
  '#e2445c',
  '#7f5347',
  '#00c875',
  '#fdab3d',
  '#0086c0',
  '#ff5ac4',
];

export function getStatusColor(status) {
  const found = STATUS_OPTIONS.find((s) => s.value === (status || ''));
  return found ? found.color : '#c4c4c4';
}

export function getStatusPillStyle(status) {
  switch (status || '') {
    case 'Done':
      return { bg: '#dcfce7', color: '#15803d', dot: '#16a34a', border: '#bbf7d0' };
    case 'Working on it':
      return { bg: '#fef3c7', color: '#b45309', dot: '#f59e0b', border: '#fde68a' };
    case 'Stuck':
      return { bg: '#fee2e2', color: '#b91c1c', dot: '#ef4444', border: '#fecaca' };
    case 'Pending':
      return { bg: '#dbeafe', color: '#1d4ed8', dot: '#3b82f6', border: '#bfdbfe' };
    case 'Review':
      return { bg: '#ede9fe', color: '#6d28d9', dot: '#8b5cf6', border: '#ddd6fe' };
    default:
      return { bg: '#f1f5f9', color: '#64748b', dot: '#94a3b8', border: '#e2e8f0' };
  }
}

export function getPriorityColor(priority) {
  const found = PRIORITY_OPTIONS.find((p) => p.value === (priority || ''));
  return found ? found.color : '#c4c4c4';
}

export function getPriorityPillStyle(priority) {
  switch (priority || '') {
    case 'Critical':
      return { bg: '#1e293b', color: '#ffffff', dot: '#f43f5e', border: '#334155' };
    case 'High':
      return { bg: '#ede9fe', color: '#5b21b6', dot: '#7c3aed', border: '#ddd6fe' };
    case 'Medium':
      return { bg: '#e0e7ff', color: '#3730a3', dot: '#4f46e5', border: '#c7d2fe' };
    case 'Low':
      return { bg: '#e0f2fe', color: '#0369a1', dot: '#0ea5e9', border: '#bae6fd' };
    default:
      return { bg: '#f1f5f9', color: '#64748b', dot: '#94a3b8', border: '#e2e8f0' };
  }
}

export function formatBoardDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const dt = new Date(year, month, day);
  if (Number.isNaN(dt.getTime())) return dateStr;
  const currentYear = new Date().getFullYear();
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(year !== currentYear ? { year: 'numeric' } : {}),
  });
}
