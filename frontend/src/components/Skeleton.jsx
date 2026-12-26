import React from 'react';

export function DashboardSkeleton() {
  return (
    <div>
      <div className="skeleton" style={{ height: '104px', borderRadius: '14px', marginBottom: '24px' }} />
      <div className="grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton" style={{ height: '126px', borderRadius: '16px' }} />
        ))}
      </div>
      <div className="skeleton" style={{ height: '124px', borderRadius: '16px', marginBottom: '22px' }} />
      <div className="bento-analytics-grid">
        <div className="skeleton" style={{ height: '330px', borderRadius: '16px' }} />
        <div className="skeleton" style={{ height: '330px', borderRadius: '20px' }} />
      </div>
      <div className="grid-cols-2">
        <div className="skeleton" style={{ height: '270px', borderRadius: '16px' }} />
        <div className="skeleton" style={{ height: '270px', borderRadius: '16px' }} />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 6 }) {
  return (
    <div style={{ padding: '8px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div className="skeleton" style={{ height: '38px', borderRadius: '8px' }} />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: '48px', borderRadius: '8px', opacity: 1 - i * 0.1 }} />
      ))}
    </div>
  );
}
