import React, { useState, useEffect } from 'react';
import { dbmsAPI } from '../services/api';
import { TableSkeleton } from '../components/Skeleton';
import {
  Database,
  Play,
  ShieldCheck,
  Table2,
  Layers,
  Terminal,
  AlertCircle,
  CheckCircle2,
  Clock,
  KeyRound,
  RotateCcw,
} from 'lucide-react';

export default function DbmsExplorer() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tableSearch, setTableSearch] = useState('');
  const [selectedTable, setSelectedTable] = useState(null);

  const [sql, setSql] = useState('');
  const [running, setRunning] = useState(false);
  const [queryResult, setQueryResult] = useState(null);
  const [queryError, setQueryError] = useState('');

  useEffect(() => {
    fetchOverview();
  }, []);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await dbmsAPI.getOverview();
      if (res.data?.success) {
        setOverview(res.data);
        if (res.data.presetQueries?.length > 0) {
          const firstSql = res.data.presetQueries[0].sql;
          setSql(firstSql);
          executeQuery(firstSql);
        }
      } else {
        setError(res.data?.error || 'Unable to load DBMS overview.');
      }
    } catch (err) {
      console.error('Error fetching DBMS overview:', err);
      setError(err.response?.data?.error || err.message || 'Unable to load DBMS overview.');
    } finally {
      setLoading(false);
    }
  };

  const executeQuery = async (customSql) => {
    const targetSql = typeof customSql === 'string' ? customSql : sql;
    if (!targetSql.trim()) return;
    setRunning(true);
    setQueryError('');
    try {
      const res = await dbmsAPI.runQuery(targetSql);
      if (res.data.success) setQueryResult(res.data);
    } catch (err) {
      setQueryError(err.response?.data?.error || err.message || 'Query execution failed.');
      setQueryResult(null);
    } finally {
      setRunning(false);
    }
  };

  const handleInspectTable = (tbl) => {
    setSelectedTable(tbl);
    const q = `SELECT * FROM ${tbl.name} LIMIT 20`;
    setSql(q);
    executeQuery(q);
  };

  if (loading) {
    return (
      <div className="card">
        <TableSkeleton rows={8} />
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '48px 24px', maxWidth: '520px', margin: '48px auto' }}>
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: '#FEF2F2',
            color: '#DC2626',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          <AlertCircle size={24} />
        </div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
          Unable to load DBMS Explorer
        </h3>
        <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
          {error || 'Database metadata could not be retrieved from the server.'}
        </p>
        <button type="button" onClick={fetchOverview} className="btn btn-primary btn-sm">
          <RotateCcw size={14} />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const { engineInfo, tables, mongoCollections, presetQueries } = overview;
  const filteredTables = tables.filter(
    (t) =>
      t.name.toLowerCase().includes(tableSearch.toLowerCase()) ||
      t.category.toLowerCase().includes(tableSearch.toLowerCase())
  );

  return (
    <div>
      {/* Architecture Hero Banner */}
      <div className="hero-banner">
        <div className="hero-content">
          <div className="hero-eyebrow">
            <Database size={12} />
            <span>DBMS Architecture &amp; BCNF Verification</span>
          </div>
          <h2 style={{ fontSize: '1.55rem', fontWeight: 800, letterSpacing: '-0.025em', marginBottom: '6px' }}>
            Hybrid Multi-Store Engine &amp; SQL Workbench
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#CBD5E1' }}>
            Explore all {engineInfo.totalTables} Boyce-Codd Normal Form tables and {engineInfo.viewsCount} analytical views, inspect live MongoDB documents, and execute guarded read-only SQL.
          </p>
        </div>

        <div className="hero-actions">
          <div style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', padding: '10px 14px', borderRadius: '10px' }}>
            <div style={{ fontSize: '0.66rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 700 }}>Relational</div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#6EE7B7' }}>{engineInfo.mysqlMode}</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', padding: '10px 14px', borderRadius: '10px' }}>
            <div style={{ fontSize: '0.66rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 700 }}>Document</div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#DDD6FE' }}>{engineInfo.mongoMode}</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', padding: '10px 14px', borderRadius: '10px' }}>
            <div style={{ fontSize: '0.66rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 700 }}>EVM ({engineInfo.chainId || '—'})</div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#93C5FD' }}>
              {engineInfo.blockchainMode} {engineInfo.currentBlockNumber != null ? `(#${engineInfo.currentBlockNumber})` : ''}
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Store Summary */}
      <div className="grid-cols-4">
        <div className="stat-card accent-top" style={{ '--accent-color': '#2563EB' }}>
          <div className="stat-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}><Table2 size={21} /></div>
          <div className="stat-content">
            <h3>BCNF Tables / Views</h3>
            <p>{engineInfo.totalTables} / {engineInfo.viewsCount}</p>
          </div>
        </div>

        <div className="stat-card accent-top" style={{ '--accent-color': '#7C3AED' }}>
          <div className="stat-icon" style={{ background: '#F5F3FF', color: '#7C3AED' }}><Layers size={21} /></div>
          <div className="stat-content">
            <h3>Mongo Inspection Docs</h3>
            <p>{mongoCollections.inspection_docs}</p>
          </div>
        </div>

        <div className="stat-card accent-top" style={{ '--accent-color': '#D97706' }}>
          <div className="stat-icon" style={{ background: '#FFFBEB', color: '#D97706' }}><Database size={21} /></div>
          <div className="stat-content">
            <h3>Mongo Audit &amp; Repair</h3>
            <p>{mongoCollections.audit_docs + mongoCollections.repair_docs}</p>
          </div>
        </div>

        <div className="stat-card accent-top" style={{ '--accent-color': '#059669' }}>
          <div className="stat-icon" style={{ background: '#ECFDF5', color: '#059669' }}><ShieldCheck size={21} /></div>
          <div className="stat-content">
            <h3>On-Chain Events</h3>
            <p>{mongoCollections.blockchainAnchors}</p>
          </div>
        </div>
      </div>

      {/* IDE-Grade SQL Workbench */}
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Terminal size={20} color="#059669" />
            <h3 className="card-title">Live Read-Only SQL Workbench</h3>
          </div>
          <span className="badge badge-repaired">
            <span className="badge-dot" />
            SELECT / SHOW / DESCRIBE Guard Active
          </span>
        </div>

        <div style={{ marginBottom: '12px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            One-Click Analytical &amp; Viva Queries
          </div>
          <div className="chip-row" style={{ marginBottom: 0 }}>
            {presetQueries.map((pq) => (
              <button
                key={pq.id}
                type="button"
                className={`filter-chip ${sql.trim() === pq.sql.trim() ? 'active' : ''}`}
                title={pq.description}
                onClick={() => {
                  setSql(pq.sql);
                  executeQuery(pq.sql);
                }}
              >
                {pq.title}
              </button>
            ))}
          </div>
        </div>

        <div className="sql-workbench">
          <div className="sql-workbench-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div className="window-dots">
                <span style={{ background: '#EF4444' }} />
                <span style={{ background: '#F59E0B' }} />
                <span style={{ background: '#10B981' }} />
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', color: '#94A3B8' }}>ecoledger-query.sql</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setSql('')}
                style={{ background: 'rgba(255,255,255,0.08)', border: 'none', color: '#CBD5E1', padding: '4px 9px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                <RotateCcw size={12} />
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  const testBlock = 'DROP TABLE devices';
                  setSql(testBlock);
                  executeQuery(testBlock);
                }}
                style={{ background: 'rgba(239,68,68,0.18)', border: '1px solid rgba(239,68,68,0.35)', color: '#FCA5A5', padding: '4px 9px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 600 }}
              >
                Test Guard
              </button>
            </div>
          </div>

          <textarea
            className="sql-editor"
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            placeholder="Write a SELECT, SHOW TABLES, or DESCRIBE <table> query…"
          />

          <div style={{ background: '#0F172A', borderTop: '1px solid #1E293B', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
              Supports <code style={{ color: '#94A3B8' }}>JOIN</code>, <code style={{ color: '#94A3B8' }}>GROUP BY</code>, <code style={{ color: '#94A3B8' }}>COUNT/SUM/AVG</code>, <code style={{ color: '#94A3B8' }}>ORDER BY</code>, <code style={{ color: '#94A3B8' }}>LIMIT</code>
            </span>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => executeQuery(sql)} disabled={running}>
              <Play size={14} />
              <span>{running ? 'Executing…' : 'Run Query'}</span>
            </button>
          </div>
        </div>

        {queryError && (
          <div style={{ marginTop: '14px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', padding: '12px 14px', borderRadius: '10px', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={18} />
            <span><strong>SQL Guard / Error:</strong> {queryError}</span>
          </div>
        )}

        {queryResult && (
          <div style={{ marginTop: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#047857', fontWeight: 700 }}>
                <CheckCircle2 size={15} />
                <span>{queryResult.rowCount} row(s) returned</span>
              </span>
              <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                <Clock size={13} />
                <span>{queryResult.executionTimeMs} ms • {queryResult.engineMode}</span>
              </span>
            </div>

            <div className="table-responsive" style={{ maxHeight: '380px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '10px' }}>
              <table>
                <thead>
                  <tr>
                    {queryResult.columns.map((col) => (
                      <th key={col}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {queryResult.rows.length === 0 ? (
                    <tr>
                      <td colSpan={Math.max(1, queryResult.columns.length)} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>
                        0 rows returned.
                      </td>
                    </tr>
                  ) : (
                    queryResult.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {queryResult.columns.map((col) => {
                          const val = row[col];
                          const display =
                            val === null || val === undefined
                              ? 'NULL'
                              : typeof val === 'string' && val.startsWith('data:image/')
                                ? '[QR_DATA_URL]'
                                : String(val);
                          return (
                            <td key={col} style={{ fontFamily: typeof val === 'number' ? 'var(--font-mono)' : 'inherit', fontSize: '0.81rem', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={display}>
                              {display}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 15-Table Schema Catalog */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card-header" style={{ padding: '18px 22px 14px', marginBottom: 0, flexWrap: 'wrap' }}>
          <div>
            <h3 className="card-title">BCNF Relational Schema Catalog ({tables.length} Tables)</h3>
            <p style={{ fontSize: '0.78rem', color: '#64748B' }}>
              Click Query to inspect live rows and schema keys in the workbench above.
            </p>
          </div>
          <input
            type="text"
            placeholder="Filter tables or domain…"
            value={tableSearch}
            onChange={(e) => setTableSearch(e.target.value)}
            style={{ maxWidth: '250px' }}
          />
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Table</th>
                <th>Domain Layer</th>
                <th>Primary Key</th>
                <th>Foreign Keys</th>
                <th>Cols</th>
                <th>Rows</th>
                <th>Form</th>
                <th style={{ textAlign: 'right' }}>Inspect</th>
              </tr>
            </thead>
            <tbody>
              {filteredTables.map((tbl) => (
                <tr key={tbl.name}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-main)' }}>{tbl.name}</td>
                  <td>{tbl.category}</td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '0.74rem', background: 'rgba(245, 158, 11, 0.14)', color: '#B45309', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '2px 7px', borderRadius: '6px', fontWeight: 700 }}>
                      <KeyRound size={11} />
                      {tbl.primaryKey}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {tbl.foreignKeys.length > 0 ? tbl.foreignKeys.join(', ') : <span style={{ color: 'var(--text-light)' }}>Root Relation</span>}
                  </td>
                  <td className="tabular-nums">{tbl.columnCount}</td>
                  <td className="tabular-nums" style={{ fontWeight: 700, color: 'var(--text-main)' }}>{tbl.rowCount}</td>
                  <td><span className="badge badge-repaired">{tbl.normalForm}</span></td>
                  <td style={{ textAlign: 'right' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleInspectTable(tbl)}>
                      Query
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedTable && (
          <div style={{ margin: '18px 22px 22px', background: 'var(--surface-subtle)', border: '1px solid var(--border)', borderRadius: '12px', padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-main)' }}>
                DESCRIBE {selectedTable.name}
              </strong>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => executeQuery(`DESCRIBE ${selectedTable.name}`)}>
                Run in Workbench
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {selectedTable.columns.map((c) => (
                <div key={c.Field} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '6px 10px', fontSize: '0.76rem' }}>
                  <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-main)' }}>{c.Field}</strong>{' '}
                  <span style={{ color: 'var(--text-muted)' }}>{c.Type}</span>
                  {c.Key && (
                    <span style={{ marginLeft: '6px', fontSize: '0.67rem', fontWeight: 800, color: c.Key === 'PRI' ? '#B45309' : '#2563EB' }}>
                      [{c.Key}]
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
