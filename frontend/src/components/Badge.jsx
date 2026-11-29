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
  return <span className={`badge ${badgeClass}`}>{label}</span>;
}

export function RecommendationBadge({ type }) {
  if (!type) return null;

  let bg = '#E2E8F0';
  let color = '#334155';

  switch (type.toUpperCase()) {
    case 'REUSE':
      bg = '#DCFCE7';
      color = '#15803D';
      break;
    case 'REPAIR':
      bg = '#DBEAFE';
      color = '#1D4ED8';
      break;
    case 'REFURBISH':
      bg = '#F3E8FF';
      color = '#7E22CE';
      break;
    case 'DONATE':
      bg = '#FEF9C3';
      color = '#A16207';
      break;
    case 'RECYCLE':
      bg = '#CCFBF1';
      color = '#0F766E';
      break;
    case 'SPECIAL DISPOSAL':
      bg = '#FFE4E6';
      color = '#BE123C';
      break;
    default:
      bg = '#E2E8F0';
      color = '#334155';
  }

  return (
    <span
      style={{
        backgroundColor: bg,
        color,
        padding: '4px 10px',
        borderRadius: '12px',
        fontSize: '0.75rem',
        fontWeight: '700',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
      }}
    >
      {type}
    </span>
  );
}
