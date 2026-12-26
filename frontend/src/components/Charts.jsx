import React, { useState } from 'react';

const PALETTE = [
  '#10B981',
  '#0F766E',
  '#2563EB',
  '#7C3AED',
  '#D97706',
  '#E11D48',
  '#0284C7',
  '#4F46E5',
];

function smoothCurvePath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x},${points[0].y}`;
  let d = `M ${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx},${p0.y} ${cx},${p1.y} ${p1.x},${p1.y}`;
  }
  return d;
}

/**
 * Interactive SVG Donut Chart (theme-aware for Alabaster Light & Carbon Obsidian Dark).
 */
export function DonutChart({ data = [], centerLabel = 'Total', size = 212, colors = PALETTE }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const filtered = data.filter((d) => Number(d.value) > 0);
  const total = filtered.reduce((acc, d) => acc + Number(d.value), 0);

  if (total === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '44px 10px', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
        No distribution data available.
      </div>
    );
  }

  const strokeWidth = 24;
  const radius = (size - strokeWidth - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const cx = size / 2;
  const cy = size / 2;

  let cumulativePct = 0;
  const segments = filtered.map((item, idx) => {
    const pct = Number(item.value) / total;
    const gap = filtered.length > 1 ? 3 : 0;
    const arcLen = Math.max(0, pct * circumference - gap);
    const dashArray = `${arcLen} ${circumference}`;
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
    <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="transparent"
            stroke="var(--surface-subtle)"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg, idx) => {
            const isActive = hoveredIdx === idx;
            return (
              <circle
                key={seg.label}
                cx={cx}
                cy={cy}
                r={radius}
                fill="transparent"
                stroke={seg.color}
                strokeWidth={isActive ? strokeWidth + 5 : strokeWidth}
                strokeDasharray={seg.dashArray}
                strokeDashoffset={seg.dashOffset}
                strokeLinecap="butt"
                style={{
                  transition: 'stroke-width 0.18s ease, opacity 0.18s ease',
                  opacity: hoveredIdx !== null && !isActive ? 0.34 : 1,
                  cursor: 'pointer',
                }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}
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
            padding: '0 26px',
          }}
        >
          <span className="tabular-nums" style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--text-main)', lineHeight: 1.08, letterSpacing: '-0.03em' }}>
            {activeSeg ? activeSeg.value : total}
          </span>
          <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', maxWidth: '108px', marginTop: '3px', lineHeight: 1.25 }}>
            {activeSeg ? `${activeSeg.label} (${Math.round(activeSeg.pct * 100)}%)` : centerLabel}
          </span>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: '185px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
        {segments.map((seg, idx) => {
          const isActive = hoveredIdx === idx;
          return (
            <div
              key={seg.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '0.795rem',
                padding: '6.5px 10px',
                borderRadius: '9px',
                cursor: 'pointer',
                background: isActive ? 'var(--surface-subtle)' : 'transparent',
                border: `1px solid ${isActive ? 'var(--border)' : 'transparent'}`,
                transition: 'all 0.14s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: seg.color, flexShrink: 0 }} />
                <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{seg.label}</span>
              </div>
              <span className="tabular-nums" style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>
                {seg.value}{' '}
                <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({Math.round(seg.pct * 100)}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Interactive 12-Month Smooth Bezier Area Telemetry Chart (theme-aware).
 */
export function TrendAreaChart({ data = [], height = 248 }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '44px', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
        No monthly trend records found.
      </div>
    );
  }

  const width = 720;
  const padL = 34;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxVal = Math.max(
    4,
    ...data.map((d) =>
      Math.max(
        d.registered || 0,
        (d.repaired || 0) + (d.donated || 0) + (d.recycled || 0) + (d.specialDisposal || 0)
      )
    )
  );
  const yMax = Math.ceil(maxVal * 1.2);

  const xFor = (i) => (data.length === 1 ? padL + plotW / 2 : padL + (i / (data.length - 1)) * plotW);
  const yFor = (val) => padT + plotH - (val / yMax) * plotH;

  const intakePts = data.map((d, i) => ({ x: xFor(i), y: yFor(d.registered || 0) }));
  const circularTotals = data.map((d) => (d.repaired || 0) + (d.donated || 0) + (d.recycled || 0));
  const circPts = circularTotals.map((v, i) => ({ x: xFor(i), y: yFor(v) }));

  const intakeLine = smoothCurvePath(intakePts);
  const circLine = smoothCurvePath(circPts);
  const intakeArea = `${intakeLine} L ${intakePts[intakePts.length - 1].x},${yFor(0)} L ${intakePts[0].x},${yFor(0)} Z`;
  const circArea = `${circLine} L ${circPts[circPts.length - 1].x},${yFor(0)} L ${circPts[0].x},${yFor(0)} Z`;

  const yTicks = [0, Math.round(yMax / 2), yMax];
  const barWidth = Math.max(8, Math.min(18, plotW / data.length - 16));

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ display: 'flex', gap: '16px', marginBottom: '12px', fontSize: '0.735rem', fontWeight: 600, flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
          <span style={{ width: '12px', height: '3px', borderRadius: '2px', background: '#2563EB', display: 'inline-block' }} />
          Total Intake
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
          <span style={{ width: '12px', height: '3px', borderRadius: '2px', background: '#10B981', display: 'inline-block' }} />
          Circular Diverted
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
          <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: 'rgba(217, 119, 6, 0.35)', display: 'inline-block' }} />
          Certified Disposed
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="ecoIntakeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
          </linearGradient>
          <linearGradient id="ecoCircGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="var(--border)" strokeDasharray="3 4" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10.5" fill="var(--text-muted)" fontWeight="500">
                {tick}
              </text>
            </g>
          );
        })}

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
              fill={hoverIdx === i ? 'rgba(217, 119, 6, 0.52)' : 'rgba(217, 119, 6, 0.24)'}
              style={{ transition: 'fill 0.14s ease' }}
            />
          );
        })}

        <path d={intakeArea} fill="url(#ecoIntakeGrad)" />
        <path d={circArea} fill="url(#ecoCircGrad)" />
        <path d={intakeLine} fill="none" stroke="#2563EB" strokeWidth="2.4" strokeLinecap="round" />
        <path d={circLine} fill="none" stroke="#10B981" strokeWidth="2.4" strokeLinecap="round" />

        {data.map((d, i) => {
          const cx = xFor(i);
          const isHover = hoverIdx === i;
          return (
            <g key={d.month}>
              {isHover && (
                <line x1={cx} y1={padT} x2={cx} y2={padT + plotH} stroke="var(--text-muted)" strokeWidth="1" strokeDasharray="3 3" />
              )}
              <circle
                cx={cx}
                cy={intakePts[i].y}
                r={isHover ? 5.5 : 3.2}
                fill={isHover ? '#2563EB' : 'var(--surface)'}
                stroke="#2563EB"
                strokeWidth="2.2"
              />
              <circle
                cx={cx}
                cy={circPts[i].y}
                r={isHover ? 5.5 : 3.2}
                fill={isHover ? '#10B981' : 'var(--surface)'}
                stroke="#10B981"
                strokeWidth="2.2"
              />
              <text
                x={cx}
                y={height - 7}
                textAnchor="middle"
                fontSize="10.2"
                fill={isHover ? 'var(--text-main)' : 'var(--text-muted)'}
                fontWeight={isHover ? '700' : '500'}
              >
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

      <div
        style={{
          marginTop: '12px',
          minHeight: '38px',
          background: hoverIdx !== null ? '#0E241C' : 'var(--surface-subtle)',
          color: hoverIdx !== null ? '#F4F7F5' : 'var(--text-muted)',
          border: `1px solid ${hoverIdx !== null ? 'rgba(52, 211, 153, 0.28)' : 'var(--border-subtle)'}`,
          borderRadius: '10px',
          padding: '8px 14px',
          fontSize: '0.765rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          transition: 'all 0.16s ease',
        }}
      >
        {hoverIdx !== null && data[hoverIdx] ? (
          <>
            <strong style={{ color: '#FFFFFF', fontFamily: 'var(--font-mono)' }}>{data[hoverIdx].label}</strong>
            <span>Intake: <strong className="tabular-nums">{data[hoverIdx].registered}</strong></span>
            <span style={{ color: '#6EE7B7' }}>Repaired: <strong className="tabular-nums">{data[hoverIdx].repaired}</strong></span>
            <span style={{ color: '#C4B5FD' }}>Donated: <strong className="tabular-nums">{data[hoverIdx].donated}</strong></span>
            <span style={{ color: '#5EEAD4' }}>Recycled: <strong className="tabular-nums">{data[hoverIdx].recycled}</strong></span>
            <span style={{ color: '#FDA4AF' }}>Special: <strong className="tabular-nums">{data[hoverIdx].specialDisposal}</strong></span>
          </>
        ) : (
          <span>Hover over any month to inspect exact intake and circular disposition counts.</span>
        )}
      </div>
    </div>
  );
}

/**
 * Ranked Horizontal Bar Chart (theme-aware).
 */
export function HorizontalBarChart({ items = [], valueSuffix = 'units' }) {
  const max = Math.max(1, ...items.map((it) => Number(it.value || 0)));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '13px' }}>
      {items.map((item, idx) => {
        const val = Number(item.value || 0);
        const pct = Math.round((val / max) * 100);
        return (
          <div key={item.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.815rem', fontWeight: 600, marginBottom: '6px', gap: '8px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--text-main)', minWidth: 0 }}>
                <span
                  style={{
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    color: idx === 0 ? '#047857' : 'var(--text-muted)',
                    background: idx === 0 ? 'rgba(16, 185, 129, 0.14)' : 'var(--surface-subtle)',
                    padding: '1.5px 6px',
                    borderRadius: '6px',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  0{idx + 1}
                </span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</span>
              </span>
              <span className="tabular-nums" style={{ color: 'var(--text-muted)', flexShrink: 0, fontSize: '0.765rem' }}>
                <strong style={{ color: 'var(--text-main)' }}>{val}</strong> {valueSuffix}
                {item.extra ? <span style={{ color: '#10B981', marginLeft: '6px', fontWeight: 700 }}>{item.extra}</span> : ''}
              </span>
            </div>
            <div style={{ width: '100%', height: '7px', background: 'var(--surface-subtle)', borderRadius: '999px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.max(pct, 5)}%`,
                  height: '100%',
                  background: idx === 0
                    ? 'linear-gradient(90deg, #10B981, #059669)'
                    : 'linear-gradient(90deg, #2C3E38, #111816)',
                  borderRadius: '999px',
                  transition: 'width 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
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
 * Institutional Diversion Rate Gauge vs UN Monitor 2024 & India CPCB FY26 Target.
 * Supports variant="light" (default, theme-aware) and variant="dark" (for Deep Botanical Forest Spotlight card).
 */
export function BenchmarkGauge({ institutionalRate = 0, globalRate = 22.3, cpcbTarget = 70.0, variant = 'light' }) {
  const isDarkSurface = variant === 'dark';
  const clamped = Math.min(100, Math.max(0, Number(institutionalRate || 0)));
  const deltaVsGlobal = (clamped - globalRate).toFixed(1);

  return (
    <div
      style={{
        background: isDarkSurface ? 'rgba(255, 255, 255, 0.06)' : 'var(--surface-subtle)',
        border: `1px solid ${isDarkSurface ? 'rgba(255, 255, 255, 0.12)' : 'var(--border)'}`,
        borderRadius: '12px',
        padding: '14px 16px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: isDarkSurface ? '#D1DFD8' : 'var(--text-main)' }}>
          Diversion vs UN 2024 &amp; CPCB Target
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            className="badge"
            style={{
              background: isDarkSurface
                ? clamped >= globalRate ? 'rgba(52, 211, 153, 0.18)' : 'rgba(248, 113, 113, 0.18)'
                : clamped >= globalRate ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.12)',
              color: isDarkSurface
                ? clamped >= globalRate ? '#6EE7B7' : '#FCA5A5'
                : clamped >= globalRate ? '#047857' : '#B91C1C',
              borderColor: 'transparent',
            }}
          >
            {Number(deltaVsGlobal) >= 0 ? `+${deltaVsGlobal}%` : `${deltaVsGlobal}%`} vs UN
          </span>
          <span className="tabular-nums" style={{ fontSize: '0.9rem', fontWeight: 700, color: isDarkSurface ? '#34D399' : '#059669' }}>
            {clamped.toFixed(1)}%
          </span>
        </div>
      </div>

      <div
        style={{
          position: 'relative',
          height: '10px',
          background: isDarkSurface ? 'rgba(255, 255, 255, 0.14)' : 'var(--border)',
          borderRadius: '999px',
          overflow: 'visible',
          margin: '8px 0 24px',
        }}
      >
        <div
          style={{
            width: `${clamped}%`,
            height: '100%',
            background: isDarkSurface
              ? 'linear-gradient(90deg, #10B981, #6EE7B7)'
              : 'linear-gradient(90deg, #34D399, #059669)',
            borderRadius: '999px',
            boxShadow: isDarkSurface ? '0 0 12px rgba(52, 211, 153, 0.45)' : '0 2px 6px rgba(5, 150, 105, 0.25)',
            transition: 'width 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: `${globalRate}%`,
            top: '-4px',
            bottom: '-4px',
            width: '2px',
            background: isDarkSurface ? '#FCA5A5' : '#DC2626',
            borderRadius: '2px',
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: '17px',
              left: '-22px',
              fontSize: '0.64rem',
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              color: isDarkSurface ? '#FCA5A5' : '#DC2626',
              whiteSpace: 'nowrap',
            }}
          >
            UN {globalRate}%
          </span>
        </div>
        <div
          style={{
            position: 'absolute',
            left: `${cpcbTarget}%`,
            top: '-4px',
            bottom: '-4px',
            width: '2px',
            background: isDarkSurface ? '#93C5FD' : '#2563EB',
            borderRadius: '2px',
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: '17px',
              left: '-28px',
              fontSize: '0.64rem',
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              color: isDarkSurface ? '#93C5FD' : '#2563EB',
              whiteSpace: 'nowrap',
            }}
          >
            CPCB {cpcbTarget}%
          </span>
        </div>
      </div>
    </div>
  );
}
