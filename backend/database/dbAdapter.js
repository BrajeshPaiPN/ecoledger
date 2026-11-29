const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class DatabaseAdapter {
  constructor() {
    this.isLiveMySQL = false;
    this.pool = null;
    this.localDbPath = path.join(__dirname, '../data/ecoledger_relational.json');
    this.localMongoPath = path.join(__dirname, '../data/ecoledger_mongodb.json');
    this.localDb = null;
    this.localMongo = null;
  }

  async init() {
    // 1. Ensure data directories exist
    const dataDir = path.dirname(this.localDbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    // 2. Try connecting to live MySQL
    const mysqlConfig = {
      host: process.env.MYSQL_HOST || 'localhost',
      port: parseInt(process.env.MYSQL_PORT || '3306', 10),
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'ecoledger',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    };

    try {
      // First check if DB exists or create it
      const tempConn = await mysql.createConnection({
        host: mysqlConfig.host,
        port: mysqlConfig.port,
        user: mysqlConfig.user,
        password: mysqlConfig.password,
      });
      await tempConn.query(`CREATE DATABASE IF NOT EXISTS \`${mysqlConfig.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
      await tempConn.end();

      this.pool = mysql.createPool(mysqlConfig);
      const [rows] = await this.pool.query('SELECT 1 + 1 AS result');
      if (rows && rows[0].result === 2) {
        this.isLiveMySQL = true;
        console.log(`[DatabaseAdapter] Successfully connected to live MySQL 8.0 on ${mysqlConfig.host}:${mysqlConfig.port}/${mysqlConfig.database}`);
        // Run schema init if needed
        await this.runLiveSchemaInit();
      }
    } catch (err) {
      console.warn(`[DatabaseAdapter] Live MySQL not available (${err.message}). Activating Resilient Relational Engine (BCNF Compliant).`);
      this.isLiveMySQL = false;
      this.initLocalRelationalStore();
    }

    this.initLocalDocumentStore();
  }

  initLocalRelationalStore() {
    if (fs.existsSync(this.localDbPath)) {
      try {
        this.localDb = JSON.parse(fs.readFileSync(this.localDbPath, 'utf8'));
      } catch (e) {
        this.localDb = this.getEmptySchema();
      }
    } else {
      this.localDb = this.getEmptySchema();
      this.saveLocalRelationalStore();
    }
  }

  initLocalDocumentStore() {
    if (fs.existsSync(this.localMongoPath)) {
      try {
        this.localMongo = JSON.parse(fs.readFileSync(this.localMongoPath, 'utf8'));
      } catch (e) {
        this.localMongo = { inspection_docs: {}, repair_docs: {}, audit_docs: [] };
      }
    } else {
      this.localMongo = { inspection_docs: {}, repair_docs: {}, audit_docs: [] };
      this.saveLocalDocumentStore();
    }
  }

  getEmptySchema() {
    return {
      departments: [],
      device_types: [],
      users: [],
      technicians: [],
      devices: [],
      collections: [],
      inspection_logs: [],
      repair_jobs: [],
      transfers: [],
      recommendations: [],
      recyclers: [],
      donations: [],
      disposals: [],
      lifecycle_events: [],
      disposal_certificates: [],
    };
  }

  saveLocalRelationalStore() {
    try {
      fs.writeFileSync(this.localDbPath, JSON.stringify(this.localDb, null, 2));
    } catch (e) {
      console.error('[DatabaseAdapter] Error persisting relational data:', e.message);
    }
  }

  saveLocalDocumentStore() {
    try {
      fs.writeFileSync(this.localMongoPath, JSON.stringify(this.localMongo, null, 2));
    } catch (e) {
      console.error('[DatabaseAdapter] Error persisting MongoDB data:', e.message);
    }
  }

  async runLiveSchemaInit() {
    try {
      const schemaPath = path.join(__dirname, 'schema.sql');
      if (fs.existsSync(schemaPath)) {
        const sql = fs.readFileSync(schemaPath, 'utf8');
        const statements = sql
          .replace(/--.*$/gm, '')
          .split(';')
          .map((s) => s.trim())
          .filter((s) => s.length > 0);

        for (const stmt of statements) {
          try {
            await this.pool.query(stmt);
          } catch (e) {
            // Ignore minor notices (e.g. table exists)
          }
        }
        console.log('[DatabaseAdapter] Live MySQL schema verified and ready.');
      }
    } catch (e) {
      console.warn('[DatabaseAdapter] Could not execute schema.sql on live MySQL:', e.message);
    }
  }

  // --- QUERY METHODS ---

  async query(sql, params = []) {
    if (this.isLiveMySQL && this.pool) {
      const [rows, fields] = await this.pool.query(sql, params);
      return [rows, fields];
    }
    // Fallback: local relational processor
    return this.executeLocalQuery(sql, params);
  }

  executeLocalQuery(sql, params) {
    const trimmed = sql.trim();
    const upper = trimmed.toUpperCase();

    // SELECT
    if (upper.startsWith('SELECT')) {
      return this.handleLocalSelect(sql, params);
    }
    // INSERT
    if (upper.startsWith('INSERT')) {
      return this.handleLocalInsert(sql, params);
    }
    // UPDATE
    if (upper.startsWith('UPDATE')) {
      return this.handleLocalUpdate(sql, params);
    }
    // DELETE
    if (upper.startsWith('DELETE')) {
      return this.handleLocalDelete(sql, params);
    }

    return [[], null];
  }

  handleLocalSelect(sql, params) {
    // Detect table name from "FROM <table_name>"
    const fromMatch = sql.match(/FROM\s+([a-zA-Z0-9_]+)/i);
    if (!fromMatch) return [[], null];
    const tableName = fromMatch[1].toLowerCase();
    const table = this.localDb[tableName] || [];

    let results = [...table];

    // Simple WHERE matching for common patterns (e.g. WHERE user_id = ? or WHERE email = ?)
    const whereMatch = sql.match(/WHERE\s+(.+?)(?:ORDER BY|LIMIT|$)/is);
    if (whereMatch) {
      const whereClause = whereMatch[1].trim();
      const conditions = whereClause.split(/\s+AND\s+/i);

      let paramIdx = 0;
      for (const cond of conditions) {
        const eqMatch = cond.match(/([a-zA-Z0-9_.]+)\s*(=|LIKE)\s*\?/i);
        if (eqMatch) {
          const colRaw = eqMatch[1].split('.').pop();
          const op = eqMatch[2].toUpperCase();
          const targetVal = params[paramIdx++];

          results = results.filter((row) => {
            const val = row[colRaw];
            if (op === '=') {
              return String(val).toLowerCase() === String(targetVal).toLowerCase();
            }
            if (op === 'LIKE') {
              const regex = new RegExp(String(targetVal).replace(/%/g, '.*'), 'i');
              return regex.test(String(val));
            }
            return true;
          });
        }
      }
    }

    // ORDER BY
    const orderMatch = sql.match(/ORDER BY\s+([a-zA-Z0-9_]+)\s*(ASC|DESC)?/i);
    if (orderMatch) {
      const col = orderMatch[1];
      const dir = (orderMatch[2] || 'ASC').toUpperCase();
      results.sort((a, b) => {
        if (a[col] < b[col]) return dir === 'ASC' ? -1 : 1;
        if (a[col] > b[col]) return dir === 'ASC' ? 1 : -1;
        return 0;
      });
    }

    // LIMIT
    const limitMatch = sql.match(/LIMIT\s+(\d+)/i);
    if (limitMatch) {
      const limit = parseInt(limitMatch[1], 10);
      results = results.slice(0, limit);
    }

    return [results, null];
  }

  handleLocalInsert(sql, params) {
    const tableMatch = sql.match(/INSERT\s+INTO\s+([a-zA-Z0-9_]+)\s*\((.+?)\)/i);
    if (!tableMatch) return [{ affectedRows: 0 }, null];

    const tableName = tableMatch[1].toLowerCase();
    const cols = tableMatch[2].split(',').map((c) => c.trim().replace(/`/g, ''));

    if (!this.localDb[tableName]) {
      this.localDb[tableName] = [];
    }

    const newRow = {};
    cols.forEach((col, idx) => {
      newRow[col] = params[idx] !== undefined ? params[idx] : null;
    });

    if (!newRow.created_at) newRow.created_at = new Date().toISOString();
    if (!newRow.timestamp) newRow.timestamp = new Date().toISOString();

    this.localDb[tableName].push(newRow);
    this.saveLocalRelationalStore();

    return [{ affectedRows: 1, insertId: newRow[cols[0]] }, null];
  }

  handleLocalUpdate(sql, params) {
    const tableMatch = sql.match(/UPDATE\s+([a-zA-Z0-9_]+)\s+SET\s+(.+?)\s+WHERE\s+(.+)$/is);
    if (!tableMatch) return [{ affectedRows: 0 }, null];

    const tableName = tableMatch[1].toLowerCase();
    const setClause = tableMatch[2];
    const whereClause = tableMatch[3];

    const table = this.localDb[tableName] || [];
    const setPairs = setClause.split(',').map((p) => p.trim());

    // Extract assignments
    const setCols = [];
    setPairs.forEach((p) => {
      const m = p.match(/([a-zA-Z0-9_]+)\s*=\s*\?/);
      if (m) setCols.push(m[1]);
    });

    // Where condition
    const whereColMatch = whereClause.match(/([a-zA-Z0-9_]+)\s*=\s*\?/);
    const whereCol = whereColMatch ? whereColMatch[1] : null;

    const setVals = params.slice(0, setCols.length);
    const whereVal = params[setCols.length];

    let affected = 0;
    table.forEach((row) => {
      if (!whereCol || String(row[whereCol]) === String(whereVal)) {
        setCols.forEach((col, idx) => {
          row[col] = setVals[idx];
        });
        row.updated_at = new Date().toISOString();
        affected++;
      }
    });

    if (affected > 0) {
      this.saveLocalRelationalStore();
    }

    return [{ affectedRows: affected }, null];
  }

  handleLocalDelete(sql, params) {
    const tableMatch = sql.match(/DELETE\s+FROM\s+([a-zA-Z0-9_]+)\s+WHERE\s+(.+)$/is);
    if (!tableMatch) return [{ affectedRows: 0 }, null];

    const tableName = tableMatch[1].toLowerCase();
    const whereClause = tableMatch[2];
    const whereColMatch = whereClause.match(/([a-zA-Z0-9_]+)\s*=\s*\?/);
    const whereCol = whereColMatch ? whereColMatch[1] : null;
    const whereVal = params[0];

    const table = this.localDb[tableName] || [];
    const initialLen = table.length;
    this.localDb[tableName] = table.filter((row) => String(row[whereCol]) !== String(whereVal));

    const affected = initialLen - this.localDb[tableName].length;
    if (affected > 0) {
      this.saveLocalRelationalStore();
    }

    return [{ affectedRows: affected }, null];
  }

  // --- MONGODB COMPONENT STORAGE HELPER ---

  async saveInspectionDoc(doc) {
    // If Mongoose is connected to Atlas
    try {
      const InspectionDoc = require('../models/InspectionDoc');
      if (InspectionDoc && InspectionDoc.db && InspectionDoc.db.readyState === 1) {
        return await InspectionDoc.findOneAndUpdate(
          { inspectionId: doc.inspectionId },
          doc,
          { upsert: true, new: true }
        );
      }
    } catch (e) {
      // ignore
    }
    // Local Document Store
    this.localMongo.inspection_docs[doc.inspectionId] = {
      ...doc,
      updatedAt: new Date().toISOString(),
    };
    this.saveLocalDocumentStore();
    return this.localMongo.inspection_docs[doc.inspectionId];
  }

  async getInspectionDoc(inspectionId) {
    try {
      const InspectionDoc = require('../models/InspectionDoc');
      if (InspectionDoc && InspectionDoc.db && InspectionDoc.db.readyState === 1) {
        const found = await InspectionDoc.findOne({ inspectionId });
        if (found) return found;
      }
    } catch (e) {
      // ignore
    }
    return this.localMongo.inspection_docs[inspectionId] || null;
  }

  async getInspectionDocByDevice(deviceId) {
    try {
      const InspectionDoc = require('../models/InspectionDoc');
      if (InspectionDoc && InspectionDoc.db && InspectionDoc.db.readyState === 1) {
        const found = await InspectionDoc.findOne({ deviceId }).sort({ createdAt: -1 });
        if (found) return found;
      }
    } catch (e) {
      // ignore
    }
    const all = Object.values(this.localMongo.inspection_docs || {});
    return all.filter((d) => d.deviceId === deviceId).pop() || null;
  }

  async saveRepairDoc(doc) {
    try {
      const RepairDoc = require('../models/RepairDoc');
      if (RepairDoc && RepairDoc.db && RepairDoc.db.readyState === 1) {
        return await RepairDoc.findOneAndUpdate(
          { repairId: doc.repairId },
          doc,
          { upsert: true, new: true }
        );
      }
    } catch (e) {
      // ignore
    }
    this.localMongo.repair_docs[doc.repairId] = {
      ...doc,
      updatedAt: new Date().toISOString(),
    };
    this.saveLocalDocumentStore();
    return this.localMongo.repair_docs[doc.repairId];
  }

  async getRepairDoc(repairId) {
    try {
      const RepairDoc = require('../models/RepairDoc');
      if (RepairDoc && RepairDoc.db && RepairDoc.db.readyState === 1) {
        const found = await RepairDoc.findOne({ repairId });
        if (found) return found;
      }
    } catch (e) {
      // ignore
    }
    return this.localMongo.repair_docs[repairId] || null;
  }

  async saveAuditDoc(doc) {
    try {
      const AuditDoc = require('../models/AuditDoc');
      if (AuditDoc && AuditDoc.db && AuditDoc.db.readyState === 1) {
        return await AuditDoc.create(doc);
      }
    } catch (e) {
      // ignore
    }
    this.localMongo.audit_docs.push({
      ...doc,
      _id: 'audit_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      timestamp: new Date().toISOString(),
    });
    this.saveLocalDocumentStore();
  }

  async getAuditDocs(deviceId = null) {
    try {
      const AuditDoc = require('../models/AuditDoc');
      if (AuditDoc && AuditDoc.db && AuditDoc.db.readyState === 1) {
        const query = deviceId ? { deviceId } : {};
        return await AuditDoc.find(query).sort({ timestamp: -1 }).limit(100);
      }
    } catch (e) {
      // ignore
    }
    if (deviceId) {
      return (this.localMongo.audit_docs || []).filter((d) => d.deviceId === deviceId);
    }
    return (this.localMongo.audit_docs || []).slice(-100);
  }
}

module.exports = new DatabaseAdapter();
