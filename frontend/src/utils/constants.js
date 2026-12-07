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

export function getPriorityColor(priority) {
  const found = PRIORITY_OPTIONS.find((p) => p.value === (priority || ''));
  return found ? found.color : '#c4c4c4';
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
