const mongoose = require('mongoose');
const db = require('../database/dbAdapter');
const blockchainService = require('../services/blockchainService');

const TABLE_CATEGORIES = {
  departments: 'Master Data',
  device_types: 'Master Data',
  users: 'Governance & RBAC',
  technicians: 'Governance & RBAC',
  devices: 'Core Inventory',
  collections: 'Lifecycle Operations',
  inspection_logs: 'Lifecycle Operations',
  repair_jobs: 'Lifecycle Operations',
  transfers: 'Chain of Custody',
  recommendations: 'Decision Intelligence',
  recyclers: 'Compliance & Partners',
  donations: 'Terminal Outcomes',
  disposals: 'Terminal Outcomes',
  lifecycle_events: 'Immutable Audit Trail',
  disposal_certificates: 'Blockchain Anchors',
};

const PRESET_QUERIES = [
  {
    id: 'multi-join',
    title: '3-Way JOIN: Full Asset & Department Registry',
    description: 'Joins devices, departments, and device_types to inspect condition and valuation.',
    sql: `SELECT d.device_id, d.brand, d.model, dt.category, dp.dept_name, d.current_status, d.condition_score, d.estimated_value
FROM devices d
JOIN departments dp ON d.dept_id = dp.dept_id
JOIN device_types dt ON d.type_id = dt.type_id
ORDER BY d.estimated_value DESC
LIMIT 15`,
  },
  {
    id: 'dept-groupby',
    title: 'GROUP BY: Department Asset Valuation & Count',
    description: 'Aggregates device counts, total valuation, and average condition score per department.',
    sql: `SELECT dp.dept_name, COUNT(d.device_id) AS device_count, SUM(d.estimated_value) AS total_value_inr, ROUND(AVG(d.condition_score), 2) AS avg_condition
FROM departments dp
LEFT JOIN devices d ON dp.dept_id = d.dept_id
GROUP BY dp.dept_id, dp.dept_name
ORDER BY total_value_inr DESC`,
  },
  {
    id: 'repair-roi',
    title: 'Repair ROI: Work Orders vs Device Value',
    description: 'Joins repair_jobs, devices, and technicians to evaluate service cost efficiency.',
    sql: `SELECT r.repair_id, d.device_id, d.brand, d.model, t.name AS technician, r.status, r.repair_cost, d.estimated_value
FROM repair_jobs r
JOIN devices d ON r.device_id = d.device_id
JOIN technicians t ON r.technician_id = t.technician_id
ORDER BY r.repair_cost DESC`,
  },
  {
    id: 'hazardous-audit',
    title: 'Safety Audit: Hazardous Equipment Tracking',
    description: 'Filters all hazardous assets with their category hazard class and current status.',
    sql: `SELECT d.device_id, d.brand, d.model, dt.hazard_class, dp.dept_name, d.current_status, d.condition_score
FROM devices d
JOIN device_types dt ON d.type_id = dt.type_id
JOIN departments dp ON d.dept_id = dp.dept_id
WHERE d.hazardous = 1
ORDER BY d.condition_score ASC`,
  },
  {
    id: 'blockchain-certs',
    title: 'Polygon Blockchain Certificates & Recyclers',
    description: 'Joins disposal_certificates, disposals, devices, and authorized recyclers.',
    sql: `SELECT c.certificate_number, d.device_id, d.brand, d.model, r.name AS recycler, c.verification_status, c.block_number, c.on_chain_tx_hash
FROM disposal_certificates c
JOIN disposals dsp ON c.disposal_id = dsp.disposal_id
JOIN devices d ON dsp.device_id = d.device_id
JOIN recyclers r ON dsp.recycler_id = r.recycler_id
ORDER BY c.block_number DESC`,
  },
  {
    id: 'reco-distribution',
    title: 'Smart Engine Recommendation Distribution',
    description: 'Aggregates decision counts and average confidence across all 6 rule tiers.',
    sql: `SELECT recommendation_type, COUNT(*) AS total_decisions, ROUND(AVG(confidence_score), 2) AS avg_confidence
FROM recommendations
GROUP BY recommendation_type
ORDER BY total_decisions DESC`,
  },
  {
    id: 'reusable-assets',
    title: 'Top High-Value Reusable Candidates',
    description: 'Identifies high-condition assets (score >= 8) ready for departmental redeployment.',
    sql: `SELECT d.device_id, d.brand, d.model, dp.dept_name, d.condition_score, d.estimated_value, d.current_status
FROM devices d
JOIN departments dp ON d.dept_id = dp.dept_id
WHERE d.condition_score >= 8 AND d.hazardous = 0
ORDER BY d.estimated_value DESC
LIMIT 12`,
  },
];

exports.getDbmsOverview = async (req, res) => {
  try {
    const metadata = db.getTableMetadata();
    const tables = [];

    for (const [tableName, meta] of Object.entries(metadata)) {
      let rowCount = 0;
      if (db.isLiveMySQL) {
        const [cntRows] = await db.query(`SELECT COUNT(*) AS count FROM \`${tableName}\``);
        rowCount = cntRows && cntRows[0] ? Number(cntRows[0].count) : 0;
      } else {
        const counts = db.getTableCounts();
        rowCount = counts[tableName] || 0;
      }

      tables.push({
        name: tableName,
        rowCount,
        primaryKey: meta.pk,
        foreignKeys: meta.fks,
        columnCount: meta.columns.length,
        columns: meta.columns,
        normalForm: 'BCNF',
        category: TABLE_CATEGORIES[tableName] || 'Relational',
      });
    }

    const docCounts = db.getDocumentCounts();
    const onChainRecords = await blockchainService.getOnChainRecordCount();
    const chainStatus = await blockchainService.getChainStatus();

    res.json({
      success: true,
      engineInfo: {
        mysqlMode: db.isLiveMySQL ? 'LIVE_MYSQL_8.0' : 'RESILIENT_RELATIONAL_ENGINE',
        mongoMode: mongoose.connection.readyState === 1 ? 'LIVE_MONGODB_ATLAS' : 'RESILIENT_DOCUMENT_STORE',
        blockchainMode: blockchainService.mode,
        chainId: chainStatus.chainId,
        contractAddress: chainStatus.contractAddress,
        currentBlockNumber: chainStatus.currentBlockNumber,
        normalizationForm: 'BCNF (Boyce-Codd Normal Form)',
        totalTables: tables.length,
        viewsCount: 3,
      },
      tables,
      mongoCollections: {
        ...docCounts,
        blockchainAnchors: onChainRecords,
      },
      presetQueries: PRESET_QUERIES,
    });
  } catch (err) {
    console.error('[dbmsController.getDbmsOverview]', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.runReadOnlyQuery = async (req, res) => {
  try {
    const { sql } = req.body;
    const result = await db.executeReadOnlyQuery(sql);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};
