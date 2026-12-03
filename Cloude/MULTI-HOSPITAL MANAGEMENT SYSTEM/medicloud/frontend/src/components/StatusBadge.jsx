import React from 'react';

const STATUS_CLASS_MAP = {
  active: 'mc-badge-success',
  confirmed: 'mc-badge-success',
  completed: 'mc-badge-success',
  verified: 'mc-badge-success',
  available: 'mc-badge-success',
  admitted: 'mc-badge-success',
  resolved: 'mc-badge-success',
  pending: 'mc-badge-warning',
  acknowledged: 'mc-badge-info',
  dispatched: 'mc-badge-info',
  transferred: 'mc-badge-info',
  busy: 'mc-badge-warning',
  moderate: 'mc-badge-warning',
  high: 'mc-badge-danger',
  critical: 'mc-badge-danger',
  rejected: 'mc-badge-danger',
  suspended: 'mc-badge-danger',
  cancelled: 'mc-badge-danger',
  flagged: 'mc-badge-danger',
  inactive: 'mc-badge-neutral',
  archived: 'mc-badge-neutral',
  offline: 'mc-badge-neutral',
  on_leave: 'mc-badge-neutral',
  low: 'mc-badge-neutral',
};

export const StatusBadge = ({ status }) => {
  const key = String(status || 'neutral').toLowerCase();
  const cls = STATUS_CLASS_MAP[key] || 'mc-badge-neutral';
  return <span className={`mc-badge ${cls}`}>{String(status || 'unknown').replace(/_/g, ' ')}</span>;
};
