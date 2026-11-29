import React, { useState } from 'react';

const PALETTE = [
  '#059669',
  '#2563EB',
  '#8B5CF6',
  '#F59E0B',
  '#14B8A6',
  '#EF4444',
  '#0EA5E9',
  '#6366F1',
];

/**
 * Interactive SVG Donut Chart with center summary and hover tooltips.
 */
export function DonutChart({ data = [], centerLabel = 'Total', size = 210, colors = PALETTE }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const filtered = data.filter((d) => Number(d.value) > 0);
  const total = filtered.reduce((acc, d) => acc + Number(d.value), 0);

  if (total === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 10px', color: '#94A3B8', fontSize: '0.84rem' }}>
        No distribution data available.
      </div>
    );
  }

  const strokeWidth = 28;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const cx = size / 2;
  const cy = size / 2;

  let cumulativePct = 0;
  const segments = filtered.map((item, idx) => {
    const pct = Number(item.value) / total;
    const dashArray = `${pct * circumference} ${circumference}`;
    const dashOffset = -cumulativePct * circumference;
    cumulativePct += pct;
    return {
      ...item,
      pct,
      color: item.color || colors[idx % colors.length],
      dashArray,
      dashOffset,
    };
  });

  const activeSeg = hoveredIdx !== null ? segments[hoveredIdx] : null;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '22px', flexWrap: 'wrap', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="transparent"
            stroke="#F1F5F9"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg, idx) => (
            <circle
              key={seg.label}
              cx={cx}
              cy={cy}
              r={radius}
              fill="transparent"
              stroke={seg.color}
              strokeWidth={hoveredIdx === idx ? strokeWidth + 5 : strokeWidth}
              strokeDasharray={seg.dashArray}
              strokeDashoffset={seg.dashOffset}
              style={{
                transition: 'stroke-width 0.15s ease, opacity 0.15s ease',
                opacity: hoveredIdx !== null && hoveredIdx !== idx ? 0.45 : 1,
                cursor: 'pointer',
              }}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          ))}
        </svg>

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            textAlign: 'center',
            padding: '0 24px',
          }}
        >
          <span style={{ fontSize: '1.55rem', fontWeight: 800, color: '#0B192C', fontVariantNumeric: 'tabular-nums' }}>
            {activeSeg ? activeSeg.value : total}
          </span>
          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748B', maxWidth: '105px', lineHeight: 1.2 }}>
            {activeSeg ? `${activeSeg.label} (${Math.round(activeSeg.pct * 100)}%)` : centerLabel}
          </span>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: '170px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {segments.map((seg, idx) => (
          <div
            key={seg.label}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.82rem',
              padding: '4px 8px',
              borderRadius: '6px',
              cursor: 'pointer',
              background: hoveredIdx === idx ? '#F8FAFC' : 'transparent',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: seg.color, flexShrink: 0 }} />
              <span style={{ fontWeight: 600, color: '#1E293B' }}>{seg.label}</span>
            </div>
            <span style={{ color: '#64748B', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              {seg.value} ({Math.round(seg.pct * 100)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Interactive 12-Month Multi-Series SVG Area & Column Trend Chart.
 */
export function TrendAreaChart({ data = [], height = 230 }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: '#94A3B8', fontSize: '0.84rem' }}>
        No monthly trend records found.
      </div>
    );
  }

  const width = 660;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxVal = Math.max(
    4,
    ...data.map((d) => Math.max(d.registered || 0, (d.repaired || 0) + (d.donated || 0) + (d.recycled || 0) + (d.specialDisposal || 0)))
  );
  const yMax = Math.ceil(maxVal * 1.15);

  const xFor = (i) => (data.length === 1 ? padL + plotW / 2 : padL + (i / (data.length - 1)) * plotW);
  const yFor = (val) => padT + plotH - (val / yMax) * plotH;

  const intakePts = data.map((d, i) => `${xFor(i)},${yFor(d.registered || 0)}`).join(' ');
  const areaPath = `M ${xFor(0)},${yFor(0)} L ${data
    .map((d, i) => `${xFor(i)},${yFor(d.registered || 0)}`)
    .join(' L ')} L ${xFor(data.length - 1)},${yFor(0)} Z`;

  const circularTotals = data.map((d) => (d.repaired || 0) + (d.donated || 0) + (d.recycled || 0));
  const circPts = circularTotals.map((v, i) => `${xFor(i)},${yFor(v)}`).join(' ');

  const yTicks = [0, Math.round(yMax / 2), yMax];
  const barWidth = Math.max(8, Math.min(20, plotW / data.length - 10));

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ display: 'flex', gap: '16px', marginBottom: '10px', fontSize: '0.76rem', fontWeight: 600, flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#1E3E62' }}>
          <span style={{ width: '12px', height: '3px', background: '#2563EB', display: 'inline-block' }} />
          Total Intake Registered
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#047857' }}>
          <span style={{ width: '12px', height: '3px', background: '#059669', display: 'inline-block' }} />
          Circular Diverted (Repaired + Donated + Recycled)
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#D97706' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: 'rgba(245, 158, 11, 0.35)', display: 'inline-block' }} />
          Certified Recycled / Special
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="ecoAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal Gridlines */}
        {yTicks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748B">
                {tick}
              </text>
            </g>
          );
        })}

        {/* Recycled + Special Disposal subtle bars */}
        {data.map((d, i) => {
          const val = (d.recycled || 0) + (d.specialDisposal || 0);
          const barH = yFor(0) - yFor(val);
          return (
            <rect
              key={d.month}
              x={xFor(i) - barWidth / 2}
              y={yFor(val)}
              width={barWidth}
              height={Math.max(0, barH)}
              rx="3"
              fill="rgba(245, 158, 11, 0.35)"
            />
          );
        })}

        {/* Area + Lines */}
        <path d={areaPath} fill="url(#ecoAreaGrad)" />
        <polyline fill="none" stroke="#2563EB" strokeWidth="2.5" strokeLinejoin="round" points={intakePts} />
        <polyline fill="none" stroke="#059669" strokeWidth="2.5" strokeDasharray="5 3" strokeLinejoin="round" points={circPts} />

        {/* Data points & interactive hover columns */}
        {data.map((d, i) => {
          const cx = xFor(i);
          const cy = yFor(d.registered || 0);
          const isHover = hoverIdx === i;
          return (
            <g key={d.month}>
              {isHover && (
                <line x1={cx} y1={padT} x2={cx} y2={padT + plotH} stroke="#94A3B8" strokeWidth="1" strokeDasharray="2 2" />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isHover ? 5.5 : 3.5}
                fill={isHover ? '#1D4ED8' : '#FFFFFF'}
                stroke="#2563EB"
                strokeWidth="2"
              />
              <circle
                cx={cx}
                cy={yFor(circularTotals[i])}
                r={isHover ? 5 : 3}
                fill={isHover ? '#047857' : '#FFFFFF'}
                stroke="#059669"
                strokeWidth="2"
              />
              <text x={cx} y={height - 8} textAnchor="middle" fontSize="10" fill={isHover ? '#0B192C' : '#64748B'} fontWeight={isHover ? '700' : '500'}>
                {d.label}
              </text>
              <rect
                x={cx - plotW / data.length / 2}
                y={padT}
                width={plotW / data.length}
                height={plotH + padB}
                fill="transparent"
                style={{ cursor: 'crosshair' }}
                onMouseEnter={() => setHoverIdx(i)}
              />
            </g>
          );
        })}
      </svg>

      {hoverIdx !== null && data[hoverIdx] && (
        <div
          style={{
            marginTop: '8px',
            background: '#0B192C',
            color: '#FFFFFF',
            borderRadius: '8px',
            padding: '8px 14px',
            fontSize: '0.78rem',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <strong>{data[hoverIdx].label}</strong>
          <span>Registered: <strong>{data[hoverIdx].registered}</strong></span>
          <span style={{ color: '#34D399' }}>Repaired: <strong>{data[hoverIdx].repaired}</strong></span>
          <span style={{ color: '#C4B5FD' }}>Donated: <strong>{data[hoverIdx].donated}</strong></span>
          <span style={{ color: '#5EEAD4' }}>Recycled: <strong>{data[hoverIdx].recycled}</strong></span>
          <span style={{ color: '#FCA5A5' }}>Special: <strong>{data[hoverIdx].specialDisposal}</strong></span>
        </div>
      )}
    </div>
  );
}

/**
 * Ranked Horizontal Bar Chart for departments or categories.
 */
export function HorizontalBarChart({ items = [], barColor = '#1E3E62', valueSuffix = 'devices' }) {
  const max = Math.max(1, ...items.map((it) => Number(it.value || 0)));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
      {items.map((item) => {
        const val = Number(item.value || 0);
        const pct = Math.round((val / max) * 100);
        return (
          <div key={item.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600, marginBottom: '4px' }}>
              <span style={{ color: '#1E293B' }}>{item.label}</span>
              <span style={{ color: '#64748B', fontVariantNumeric: 'tabular-nums' }}>
                {val} {valueSuffix} {item.extra ? `• ${item.extra}` : ''}
              </span>
            </div>
            <div style={{ width: '100%', height: '8px', background: '#F1F5F9', borderRadius: '4px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.max(pct, 4)}%`,
                  height: '100%',
                  background: item.color || barColor,
                  borderRadius: '4px',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Institutional Diversion Rate vs UN Global E-waste Monitor 2024 & India CPCB EPR Target.
 */
export function BenchmarkGauge({ institutionalRate = 0, globalRate = 22.3, cpcbTarget = 70.0 }) {
  const clamped = Math.min(100, Math.max(0, Number(institutionalRate || 0)));

  return (
    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '14px 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0B192C' }}>
          Circular Diversion Benchmark (vs UN Monitor 2024 &amp; CPCB FY26 Target)
        </span>
        <span style={{ fontSize: '0.86rem', fontWeight: 800, color: clamped >= cpcbTarget ? '#059669' : '#2563EB' }}>
          RVCE EcoLedger: {clamped.toFixed(1)}%
        </span>
      </div>

      <div style={{ position: 'relative', height: '14px', background: '#E2E8F0', borderRadius: '7px', overflow: 'visible', margin: '12px 0 22px' }}>
        <div
          style={{
            width: `${clamped}%`,
            height: '100%',
            background: 'linear-gradient(90deg, #10B981, #059669)',
            borderRadius: '7px',
            transition: 'width 0.4s ease',
          }}
        />
        {/* UN Global marker */}
        <div style={{ position: 'absolute', left: `${globalRate}%`, top: '-4px', bottom: '-4px', width: '2px', background: '#DC2626' }}>
          <span style={{ position: 'absolute', top: '18px', left: '-28px', fontSize: '0.68rem', fontWeight: 700, color: '#DC2626', whiteSpace: 'nowrap' }}>
            UN Avg {globalRate}%
          </span>
        </div>
        {/* CPCB EPR Target marker */}
        <div style={{ position: 'absolute', left: `${cpcbTarget}%`, top: '-4px', bottom: '-4px', width: '2px', background: '#1D4ED8' }}>
          <span style={{ position: 'absolute', top: '18px', left: '-34px', fontSize: '0.68rem', fontWeight: 700, color: '#1D4ED8', whiteSpace: 'nowrap' }}>
            CPCB {cpcbTarget}%
          </span>
        </div>
      </div>
    </div>
  );
}
