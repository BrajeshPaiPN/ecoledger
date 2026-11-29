import React, { useState, useEffect } from 'react';
import { dbmsAPI } from '../services/api';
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
} from 'lucide-react';

export default function DbmsExplorer() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tableSearch, setTableSearch] = useState('');
  const [selectedTable, setSelectedTable] = useState(null);

  // SQL Workbench state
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
      const res = await dbmsAPI.getOverview();
      if (res.data.success) {
        setOverview(res.data);
        if (res.data.presetQueries?.length > 0) {
          const firstSql = res.data.presetQueries[0].sql;
          setSql(firstSql);
          executeQuery(firstSql);
        }
      }
    } catch (err) {
      console.error('Error fetching DBMS overview:', err);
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
      if (res.data.success) {
        setQueryResult(res.data);
      }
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

  if (loading || !overview) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
        <p>Inspecting database schema and multi-store telemetry...</p>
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
      {/* Header Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0B192C, #1E3E62)',
          color: '#FFFFFF',
          padding: '22px 24px',
          borderRadius: '14px',
          marginBottom: '22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#34D399' }}>
            DBMS Architecture &amp; BCNF Verification Console
          </div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: '4px 0' }}>
            Hybrid Multi-Store Engine &amp; Interactive SQL Workbench
          </h2>
          <p style={{ fontSize: '0.84rem', color: '#CBD5E1', maxWidth: '680px' }}>
            Explore all {engineInfo.totalTables} Boyce-Codd Normal Form tables and {engineInfo.viewsCount} analytical views, inspect live MongoDB document counts, and run read-only SQL queries.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ background: 'rgba(255,255,255,0.1)', padding: '10px 14px', borderRadius: '10px' }}>
            <div style={{ fontSize: '0.68rem', color: '#94A3B8', textTransform: 'uppercase' }}>Relational Store</div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#34D399' }}>{engineInfo.mysqlMode}</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.1)', padding: '10px 14px', borderRadius: '10px' }}>
            <div style={{ fontSize: '0.68rem', color: '#94A3B8', textTransform: 'uppercase' }}>Document Store</div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#C4B5FD' }}>{engineInfo.mongoMode}</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.1)', padding: '10px 14px', borderRadius: '10px' }}>
            <div style={{ fontSize: '0.68rem', color: '#94A3B8', textTransform: 'uppercase' }}>Polygon Ledger</div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#60A5FA' }}>{engineInfo.blockchainMode}</div>
          </div>
        </div>
      </div>

      {/* Multi-Store Summary Strip */}
      <div className="grid-cols-4">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
            <Table2 size={22} />
          </div>
          <div className="stat-content">
            <h3>BCNF Tables / Views</h3>
            <p className="tabular-nums">{engineInfo.totalTables} / {engineInfo.viewsCount}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#F3E8FF', color: '#7C3AED' }}>
            <Layers size={22} />
          </div>
          <div className="stat-content">
            <h3>Mongo Inspection Docs</h3>
            <p className="tabular-nums">{mongoCollections.inspection_docs}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>
            <Database size={22} />
          </div>
          <div className="stat-content">
            <h3>Mongo Audit &amp; Repair</h3>
            <p className="tabular-nums">{mongoCollections.audit_docs + mongoCollections.repair_docs}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
            <ShieldCheck size={22} />
          </div>
          <div className="stat-content">
            <h3>On-Chain Anchors</h3>
            <p className="tabular-nums">{mongoCollections.blockchainAnchors}</p>
          </div>
        </div>
      </div>

      {/* Interactive SQL Workbench */}
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Terminal size={20} color="#059669" />
            <h3 className="card-title">Live Read-Only SQL Workbench</h3>
          </div>
          <span style={{ fontSize: '0.75rem', background: '#ECFDF5', color: '#047857', padding: '4px 10px', borderRadius: '12px', fontWeight: 700 }}>
            SELECT / SHOW / DESCRIBE Only (Mutation Guard Active)
          </span>
        </div>

        {/* Preset Query Chips */}
        <div style={{ marginBottom: '12px' }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#64748B', marginBottom: '8px', textTransform: 'uppercase' }}>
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

        <textarea
          className="sql-editor"
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          placeholder="Write a SELECT, SHOW TABLES, or DESCRIBE <table> query..."
        />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
            Supports <code>JOIN</code>, <code>LEFT JOIN</code>, <code>GROUP BY</code>, <code>COUNT/SUM/AVG</code>, <code>ORDER BY</code>, and <code>LIMIT</code>.
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                const testBlock = 'DROP TABLE devices';
                setSql(testBlock);
                executeQuery(testBlock);
              }}
            >
              Test Mutation Guard
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => executeQuery(sql)}
              disabled={running}
            >
              <Play size={15} />
              <span>{running ? 'Executing...' : 'Run SQL Query'}</span>
            </button>
          </div>
        </div>

        {queryError && (
          <div style={{ marginTop: '14px', background: '#FEF2F2', border: '1px solid #FECDD3', color: '#991B1B', padding: '12px 14px', borderRadius: '8px', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={18} />
            <span><strong>SQL Guard / Error:</strong> {queryError}</span>
          </div>
        )}

        {queryResult && (
          <div style={{ marginTop: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', fontSize: '0.8rem', color: '#475569' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#047857', fontWeight: 700 }}>
                <CheckCircle2 size={15} />
                <span>Returned {queryResult.rowCount} row(s)</span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Clock size={14} />
                <span>{queryResult.executionTimeMs} ms • {queryResult.engineMode}</span>
              </span>
            </div>

            <div className="table-responsive" style={{ maxHeight: '380px', overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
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
                      <td colSpan={Math.max(1, queryResult.columns.length)} style={{ textAlign: 'center', color: '#64748B', padding: '24px' }}>
                        Query executed successfully with 0 rows returned.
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
                            <td key={col} style={{ fontFamily: typeof val === 'number' ? 'var(--font-mono)' : 'inherit', fontSize: '0.82rem', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={display}>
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

      {/* 15-Table BCNF Schema Catalog */}
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h3 className="card-title">BCNF Relational Schema Catalog ({tables.length} Tables)</h3>
            <p style={{ fontSize: '0.8rem', color: '#64748B' }}>
              Click any table to inspect its live rows or examine its primary &amp; foreign key constraints.
            </p>
          </div>
          <input
            type="text"
            placeholder="Filter tables or category..."
            value={tableSearch}
            onChange={(e) => setTableSearch(e.target.value)}
            style={{ maxWidth: '260px' }}
          />
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Table Name</th>
                <th>Domain Layer</th>
                <th>Primary Key</th>
                <th>Foreign Keys</th>
                <th>Columns</th>
                <th>Live Rows</th>
                <th>Normal Form</th>
                <th>Inspect</th>
              </tr>
            </thead>
            <tbody>
              {filteredTables.map((tbl) => (
                <tr key={tbl.name}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#0B192C' }}>{tbl.name}</td>
                  <td>{tbl.category}</td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '0.78rem', background: '#FEF3C7', color: '#92400E', padding: '2px 7px', borderRadius: '6px' }}>
                      <KeyRound size={11} />
                      {tbl.primaryKey}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.76rem', color: '#475569' }}>
                    {tbl.foreignKeys.length > 0 ? tbl.foreignKeys.join(', ') : <span style={{ color: '#94A3B8' }}>Root Relation</span>}
                  </td>
                  <td className="tabular-nums">{tbl.columnCount}</td>
                  <td className="tabular-nums" style={{ fontWeight: 700 }}>{tbl.rowCount}</td>
                  <td>
                    <span style={{ background: '#D1FAE5', color: '#065F46', padding: '2px 8px', borderRadius: '10px', fontSize: '0.72rem', fontWeight: 700 }}>
                      {tbl.normalForm}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleInspectTable(tbl)}
                    >
                      Query Top 20
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedTable && (
          <div style={{ marginTop: '18px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <strong style={{ fontFamily: 'var(--font-mono)', color: '#0B192C' }}>
                DESCRIBE {selectedTable.name}
              </strong>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => executeQuery(`DESCRIBE ${selectedTable.name}`)}
              >
                Run DESCRIBE in Workbench
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {selectedTable.columns.map((c) => (
                <div key={c.Field} style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '6px', padding: '6px 10px', fontSize: '0.76rem' }}>
                  <strong style={{ fontFamily: 'var(--font-mono)' }}>{c.Field}</strong>{' '}
                  <span style={{ color: '#64748B' }}>{c.Type}</span>
                  {c.Key && (
                    <span style={{ marginLeft: '5px', fontSize: '0.68rem', fontWeight: 700, color: c.Key === 'PRI' ? '#B45309' : '#2563EB' }}>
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
