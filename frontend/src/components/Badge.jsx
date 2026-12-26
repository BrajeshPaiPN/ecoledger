import React from 'react';

export function StatusBadge({ status }) {
  if (!status) return null;

  const normalized = status.toUpperCase().replace(/\s+/g, '_');
  let badgeClass = 'badge-registered';

  switch (normalized) {
    case 'REGISTERED':
      badgeClass = 'badge-registered';
      break;
    case 'COLLECTED':
      badgeClass = 'badge-collected';
      break;
    case 'INSPECTED':
      badgeClass = 'badge-inspected';
      break;
    case 'UNDER_REPAIR':
      badgeClass = 'badge-under-repair';
      break;
    case 'REPAIRED':
      badgeClass = 'badge-repaired';
      break;
    case 'READY_FOR_DISPOSAL':
      badgeClass = 'badge-ready-for-disposal';
      break;
    case 'DONATED':
      badgeClass = 'badge-donated';
      break;
    case 'RECYCLED':
      badgeClass = 'badge-recycled';
      break;
    case 'SPECIAL_DISPOSAL':
      badgeClass = 'badge-special-disposal';
      break;
    default:
      badgeClass = 'badge-registered';
  }

  const label = status.replace(/_/g, ' ');
  return (
    <span className={`badge ${badgeClass}`}>
      <span className="badge-dot" />
      <span>{label}</span>
    </span>
  );
}

export function RecommendationBadge({ type }) {
  if (!type) return null;

  let bg = '#F1F5F9';
  let color = '#334155';
  let border = '#CBD5E1';

  switch (type.toUpperCase()) {
    case 'REUSE':
      bg = '#ECFDF5';
      color = '#047857';
      border = '#A7F3D0';
      break;
    case 'REPAIR':
      bg = '#EFF6FF';
      color = '#1D4ED8';
      border = '#BFDBFE';
      break;
    case 'REFURBISH':
      bg = '#F5F3FF';
      color = '#6D28D9';
      border = '#DDD6FE';
      break;
    case 'DONATE':
      bg = '#FFFBEB';
      color = '#B45309';
      border = '#FDE68A';
      break;
    case 'RECYCLE':
      bg = '#F0FDFA';
      color = '#0F766E';
      border = '#99F6E4';
      break;
    case 'SPECIAL DISPOSAL':
      bg = '#FFF1F2';
      color = '#BE123C';
      border = '#FECDD3';
      break;
    default:
      break;
  }

  return (
    <span
      className="badge"
      style={{
        backgroundColor: bg,
        color,
        borderColor: border,
      }}
    >
      <span className="badge-dot" />
      <span>{type}</span>
    </span>
  );
}
