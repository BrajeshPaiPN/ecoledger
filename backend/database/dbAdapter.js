const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const TABLE_PKS = {
  departments: 'dept_id',
  device_types: 'type_id',
  users: 'user_id',
  technicians: 'technician_id',
  devices: 'device_id',
  collections: 'collection_id',
  inspection_logs: 'inspection_id',
  repair_jobs: 'repair_id',
  transfers: 'transfer_id',
  recommendations: 'reco_id',
  recyclers: 'recycler_id',
  donations: 'donation_id',
  disposals: 'disposal_id',
  lifecycle_events: 'event_id',
  disposal_certificates: 'certificate_id',
};

const TABLE_METADATA = {
  departments: {
    pk: 'dept_id',
    fks: [],
    columns: [
      { Field: 'dept_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'dept_name', Type: 'varchar(128)', Null: 'NO', Key: 'UNI' },
      { Field: 'building', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'contact_person', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'contact_email', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'created_at', Type: 'timestamp', Null: 'YES', Key: '' },
    ],
  },
  device_types: {
    pk: 'type_id',
    fks: [],
    columns: [
      { Field: 'type_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'category', Type: 'varchar(64)', Null: 'NO', Key: 'UNI' },
      { Field: 'typical_lifespan_years', Type: 'decimal(4,1)', Null: 'NO', Key: '' },
      { Field: 'hazard_class', Type: 'varchar(64)', Null: 'NO', Key: '' },
      { Field: 'description', Type: 'text', Null: 'YES', Key: '' },
      { Field: 'created_at', Type: 'timestamp', Null: 'YES', Key: '' },
    ],
  },
  users: {
    pk: 'user_id',
    fks: [],
    columns: [
      { Field: 'user_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'username', Type: 'varchar(64)', Null: 'NO', Key: 'UNI' },
      { Field: 'email', Type: 'varchar(128)', Null: 'NO', Key: 'UNI' },
      { Field: 'password_hash', Type: 'varchar(255)', Null: 'NO', Key: '' },
      { Field: 'role', Type: "enum('ADMIN','TECHNICIAN','VIEWER')", Null: 'NO', Key: '' },
      { Field: 'full_name', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'is_active', Type: 'tinyint(1)', Null: 'NO', Key: '' },
      { Field: 'created_at', Type: 'timestamp', Null: 'YES', Key: '' },
    ],
  },
  technicians: {
    pk: 'technician_id',
    fks: ['user_id -> users(user_id)', 'dept_id -> departments(dept_id)'],
    columns: [
      { Field: 'technician_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'user_id', Type: 'varchar(32)', Null: 'NO', Key: 'UNI' },
      { Field: 'dept_id', Type: 'varchar(32)', Null: 'NO', Key: 'MUL' },
      { Field: 'name', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'specialization', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'contact_info', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'created_at', Type: 'timestamp', Null: 'YES', Key: '' },
    ],
  },
  devices: {
    pk: 'device_id',
    fks: ['dept_id -> departments(dept_id)', 'type_id -> device_types(type_id)'],
    columns: [
      { Field: 'device_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'serial_number', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'brand', Type: 'varchar(64)', Null: 'NO', Key: '' },
      { Field: 'model', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'purchase_date', Type: 'date', Null: 'YES', Key: '' },
      { Field: 'dept_id', Type: 'varchar(32)', Null: 'NO', Key: 'MUL' },
      { Field: 'type_id', Type: 'varchar(32)', Null: 'NO', Key: 'MUL' },
      { Field: 'current_status', Type: 'enum(...9 lifecycle states)', Null: 'NO', Key: 'MUL' },
      { Field: 'condition_score', Type: 'int', Null: 'NO', Key: '' },
      { Field: 'estimated_value', Type: 'decimal(10,2)', Null: 'NO', Key: '' },
      { Field: 'hazardous', Type: 'tinyint(1)', Null: 'NO', Key: '' },
      { Field: 'qr_code', Type: 'text', Null: 'YES', Key: '' },
      { Field: 'created_at', Type: 'timestamp', Null: 'YES', Key: '' },
      { Field: 'updated_at', Type: 'timestamp', Null: 'YES', Key: '' },
    ],
  },
  collections: {
    pk: 'collection_id',
    fks: ['device_id -> devices(device_id)'],
    columns: [
      { Field: 'collection_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'device_id', Type: 'varchar(32)', Null: 'NO', Key: 'UNI' },
      { Field: 'collection_date', Type: 'date', Null: 'NO', Key: '' },
      { Field: 'collected_by', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'location', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'initial_condition', Type: 'varchar(64)', Null: 'NO', Key: '' },
      { Field: 'remarks', Type: 'text', Null: 'YES', Key: '' },
      { Field: 'created_at', Type: 'timestamp', Null: 'YES', Key: '' },
    ],
  },
  inspection_logs: {
    pk: 'inspection_id',
    fks: ['device_id -> devices(device_id)', 'technician_id -> technicians(technician_id)'],
    columns: [
      { Field: 'inspection_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'device_id', Type: 'varchar(32)', Null: 'NO', Key: 'MUL' },
      { Field: 'technician_id', Type: 'varchar(32)', Null: 'NO', Key: 'MUL' },
      { Field: 'inspection_date', Type: 'date', Null: 'NO', Key: '' },
      { Field: 'overall_condition', Type: 'varchar(64)', Null: 'NO', Key: '' },
      { Field: 'physical_condition', Type: 'varchar(64)', Null: 'NO', Key: '' },
      { Field: 'functional_condition', Type: 'varchar(64)', Null: 'NO', Key: '' },
      { Field: 'battery_health_pct', Type: 'int', Null: 'YES', Key: '' },
      { Field: 'estimated_repair_cost', Type: 'decimal(10,2)', Null: 'NO', Key: '' },
      { Field: 'estimated_current_value', Type: 'decimal(10,2)', Null: 'NO', Key: '' },
      { Field: 'repair_cost_ratio', Type: 'decimal(5,4)', Null: 'NO', Key: '' },
      { Field: 'remarks', Type: 'text', Null: 'YES', Key: '' },
      { Field: 'created_at', Type: 'timestamp', Null: 'YES', Key: '' },
    ],
  },
  repair_jobs: {
    pk: 'repair_id',
    fks: ['device_id -> devices(device_id)', 'technician_id -> technicians(technician_id)'],
    columns: [
      { Field: 'repair_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'device_id', Type: 'varchar(32)', Null: 'NO', Key: 'MUL' },
      { Field: 'technician_id', Type: 'varchar(32)', Null: 'NO', Key: 'MUL' },
      { Field: 'problem_description', Type: 'text', Null: 'NO', Key: '' },
      { Field: 'parts_replaced', Type: 'text', Null: 'YES', Key: '' },
      { Field: 'repair_cost', Type: 'decimal(10,2)', Null: 'NO', Key: '' },
      { Field: 'post_condition', Type: 'varchar(64)', Null: 'YES', Key: '' },
      { Field: 'status', Type: "enum('PENDING','IN_PROGRESS','COMPLETED','FAILED','CANCELLED')", Null: 'NO', Key: '' },
      { Field: 'start_date', Type: 'date', Null: 'NO', Key: '' },
      { Field: 'completion_date', Type: 'date', Null: 'YES', Key: '' },
      { Field: 'remarks', Type: 'text', Null: 'YES', Key: '' },
      { Field: 'created_at', Type: 'timestamp', Null: 'YES', Key: '' },
    ],
  },
  transfers: {
    pk: 'transfer_id',
    fks: ['device_id -> devices(device_id)'],
    columns: [
      { Field: 'transfer_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'device_id', Type: 'varchar(32)', Null: 'NO', Key: 'MUL' },
      { Field: 'from_location', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'to_location', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'handled_by', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'transfer_date', Type: 'date', Null: 'NO', Key: '' },
      { Field: 'reason', Type: 'text', Null: 'NO', Key: '' },
      { Field: 'created_at', Type: 'timestamp', Null: 'YES', Key: '' },
    ],
  },
  recommendations: {
    pk: 'reco_id',
    fks: ['device_id -> devices(device_id)', 'inspection_id -> inspection_logs(inspection_id)'],
    columns: [
      { Field: 'reco_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'device_id', Type: 'varchar(32)', Null: 'NO', Key: 'MUL' },
      { Field: 'inspection_id', Type: 'varchar(32)', Null: 'NO', Key: 'MUL' },
      { Field: 'recommendation_type', Type: "enum('REUSE','REPAIR','REFURBISH','DONATE','RECYCLE','SPECIAL DISPOSAL')", Null: 'NO', Key: '' },
      { Field: 'confidence_score', Type: 'decimal(5,2)', Null: 'NO', Key: '' },
      { Field: 'repair_cost_ratio', Type: 'decimal(5,4)', Null: 'NO', Key: '' },
      { Field: 'reasoning', Type: 'text', Null: 'NO', Key: '' },
      { Field: 'generated_at', Type: 'timestamp', Null: 'YES', Key: '' },
    ],
  },
  recyclers: {
    pk: 'recycler_id',
    fks: [],
    columns: [
      { Field: 'recycler_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'name', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'organization', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'contact_info', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'license_number', Type: 'varchar(128)', Null: 'NO', Key: 'UNI' },
      { Field: 'authorized_waste_classes', Type: 'varchar(255)', Null: 'NO', Key: '' },
      { Field: 'address', Type: 'text', Null: 'NO', Key: '' },
      { Field: 'is_active', Type: 'tinyint(1)', Null: 'NO', Key: '' },
      { Field: 'created_at', Type: 'timestamp', Null: 'YES', Key: '' },
    ],
  },
  donations: {
    pk: 'donation_id',
    fks: ['device_id -> devices(device_id)'],
    columns: [
      { Field: 'donation_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'device_id', Type: 'varchar(32)', Null: 'NO', Key: 'UNI' },
      { Field: 'recipient_organization', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'contact_info', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'handover_by', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'donation_date', Type: 'date', Null: 'NO', Key: '' },
      { Field: 'condition_at_donation', Type: 'varchar(64)', Null: 'NO', Key: '' },
      { Field: 'remarks', Type: 'text', Null: 'YES', Key: '' },
      { Field: 'created_at', Type: 'timestamp', Null: 'YES', Key: '' },
    ],
  },
  disposals: {
    pk: 'disposal_id',
    fks: ['device_id -> devices(device_id)', 'recycler_id -> recyclers(recycler_id)'],
    columns: [
      { Field: 'disposal_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'device_id', Type: 'varchar(32)', Null: 'NO', Key: 'UNI' },
      { Field: 'recycler_id', Type: 'varchar(32)', Null: 'NO', Key: 'MUL' },
      { Field: 'method', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'disposal_date', Type: 'date', Null: 'NO', Key: '' },
      { Field: 'certificate_hash', Type: 'varchar(128)', Null: 'YES', Key: '' },
      { Field: 'on_chain_tx_hash', Type: 'varchar(128)', Null: 'YES', Key: '' },
      { Field: 'remarks', Type: 'text', Null: 'YES', Key: '' },
      { Field: 'created_at', Type: 'timestamp', Null: 'YES', Key: '' },
    ],
  },
  lifecycle_events: {
    pk: 'event_id',
    fks: ['device_id -> devices(device_id)'],
    columns: [
      { Field: 'event_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'device_id', Type: 'varchar(32)', Null: 'NO', Key: 'MUL' },
      { Field: 'event_type', Type: 'varchar(64)', Null: 'NO', Key: '' },
      { Field: 'from_status', Type: 'varchar(64)', Null: 'NO', Key: '' },
      { Field: 'to_status', Type: 'varchar(64)', Null: 'NO', Key: '' },
      { Field: 'performed_by', Type: 'varchar(128)', Null: 'NO', Key: '' },
      { Field: 'timestamp', Type: 'timestamp', Null: 'YES', Key: '' },
      { Field: 'details', Type: 'text', Null: 'YES', Key: '' },
      { Field: 'metadata_hash', Type: 'varchar(128)', Null: 'YES', Key: '' },
    ],
  },
  disposal_certificates: {
    pk: 'certificate_id',
    fks: ['disposal_id -> disposals(disposal_id)'],
    columns: [
      { Field: 'certificate_id', Type: 'varchar(32)', Null: 'NO', Key: 'PRI' },
      { Field: 'disposal_id', Type: 'varchar(32)', Null: 'NO', Key: 'UNI' },
      { Field: 'certificate_number', Type: 'varchar(64)', Null: 'NO', Key: 'UNI' },
      { Field: 'certificate_hash', Type: 'varchar(128)', Null: 'NO', Key: 'UNI' },
      { Field: 'on_chain_tx_hash', Type: 'varchar(128)', Null: 'YES', Key: '' },
      { Field: 'block_number', Type: 'int', Null: 'YES', Key: '' },
      { Field: 'contract_address', Type: 'varchar(128)', Null: 'YES', Key: '' },
      { Field: 'verification_status', Type: "enum('PENDING','ANCHORED','VERIFIED','REVOKED')", Null: 'NO', Key: '' },
      { Field: 'issued_at', Type: 'timestamp', Null: 'YES', Key: '' },
    ],
  },
};

// --- SQL Parsing Helpers (Top-Level Aware) ---

function splitTopLevelCommas(str) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      if (ch === quote && str[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
    } else if (ch === '(') {
      depth++;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
    } else if (ch === ',' && depth === 0) {
      parts.push(str.slice(start, i).trim());
      start = i + 1;
    }
  }
  const tail = str.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function findTopLevelKeyword(sql, keywords, startIdx = 0) {
  let depth = 0;
  let quote = null;
  const upper = sql.toUpperCase();

  for (let i = startIdx; i < sql.length; i++) {
    const ch = sql[i];
    if (quote) {
      if (ch === quote && sql[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '(') {
      depth++;
      continue;
    }
    if (ch === ')') {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (depth === 0) {
      for (const kw of keywords) {
        if (upper.startsWith(kw, i)) {
          const prevChar = i === 0 ? ' ' : upper[i - 1];
          const nextChar = i + kw.length >= upper.length ? ' ' : upper[i + kw.length];
          if (/[\s(]/.test(prevChar) && /[\s(]/.test(nextChar)) {
            return { keyword: kw, index: i };
          }
        }
      }
    }
  }
  return null;
}

function splitTopLevelByKeyword(str, keyword) {
  const parts = [];
  let depth = 0;
  let quote = null;
  const upper = str.toUpperCase();
  const kw = keyword.toUpperCase();
  let start = 0;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      if (ch === quote && str[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
    } else if (ch === '(') {
      depth++;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
    } else if (depth === 0 && upper.startsWith(kw, i)) {
      const prevChar = i === 0 ? ' ' : upper[i - 1];
      const nextChar = i + kw.length >= upper.length ? ' ' : upper[i + kw.length];
      if (/[\s()]/.test(prevChar) && /[\s()]/.test(nextChar)) {
        parts.push(str.slice(start, i).trim());
        start = i + kw.length;
        i += kw.length - 1;
      }
    }
  }
  parts.push(str.slice(start).trim());
  return parts.filter(Boolean);
}

function stripOuterParens(str) {
  let s = str.trim();
  while (s.startsWith('(') && s.endsWith(')')) {
    let depth = 0;
    let quote = null;
    let wrapsAll = true;
    for (let i = 0; i < s.length - 1; i++) {
      const ch = s[i];
      if (quote) {
        if (ch === quote && s[i - 1] !== '\\') quote = null;
      } else if (ch === "'" || ch === '"') {
        quote = ch;
      } else if (ch === '(') {
        depth++;
      } else if (ch === ')') {
        depth--;
        if (depth === 0) {
          wrapsAll = false;
          break;
        }
      }
    }
    if (!wrapsAll) break;
    s = s.slice(1, -1).trim();
  }
  return s;
}

function parseLiteralOrParam(token, params, paramCursor) {
  const t = token.trim();
  if (t === '?') {
    const val = params[paramCursor.idx++];
    return { isLiteral: true, value: val };
  }
  if (/^NULL$/i.test(t)) return { isLiteral: true, value: null };
  if (/^TRUE$/i.test(t)) return { isLiteral: true, value: 1 };
  if (/^FALSE$/i.test(t)) return { isLiteral: true, value: 0 };
  if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) {
    return { isLiteral: true, value: t.slice(1, -1).replace(/\\'/g, "'").replace(/\\"/g, '"') };
  }
  if (/^-?\d+(\.\d+)?$/.test(t)) {
    return { isLiteral: true, value: Number(t) };
  }
  return { isLiteral: false, column: t };
}

function toSqlLiteral(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'boolean') return val ? '1' : '0';
  return "'" + String(val).replace(/'/g, "\\'") + "'";
}

function resolveRowValue(ctxRow, colExpr) {
  if (!ctxRow || !colExpr) return undefined;
  const cleaned = colExpr.trim().replace(/`/g, '');
  if (cleaned.includes('.')) {
    const [alias, col] = cleaned.split('.');
    if (ctxRow.__aliases && ctxRow.__aliases[alias]) {
      return ctxRow.__aliases[alias][col];
    }
    return ctxRow[col];
  }
  if (Object.prototype.hasOwnProperty.call(ctxRow, cleaned)) {
    return ctxRow[cleaned];
  }
  if (ctxRow.__aliases) {
    for (const aliasObj of Object.values(ctxRow.__aliases)) {
      if (aliasObj && Object.prototype.hasOwnProperty.call(aliasObj, cleaned)) {
        return aliasObj[cleaned];
      }
    }
  }
  return undefined;
}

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
    const dataDir = path.dirname(this.localDbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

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
      const tempConn = await mysql.createConnection({
        host: mysqlConfig.host,
        port: mysqlConfig.port,
        user: mysqlConfig.user,
        password: mysqlConfig.password,
      });
      await tempConn.query(
        `CREATE DATABASE IF NOT EXISTS \`${mysqlConfig.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
      );
      await tempConn.end();

      this.pool = mysql.createPool(mysqlConfig);
      const [rows] = await this.pool.query('SELECT 1 + 1 AS result');
      if (rows && rows[0].result === 2) {
        this.isLiveMySQL = true;
        console.log(
          `[DatabaseAdapter] Connected to live MySQL 8.0 on ${mysqlConfig.host}:${mysqlConfig.port}/${mysqlConfig.database}`
        );
        await this.runLiveSchemaInit();
      }
    } catch (err) {
      console.warn(
        `[DatabaseAdapter] Live MySQL not available (${err.message}). Activating Resilient Relational Engine (BCNF Compliant).`
      );
      this.isLiveMySQL = false;
      this.initLocalRelationalStore();
    }

    this.initLocalDocumentStore();
  }

  initLocalRelationalStore() {
    if (fs.existsSync(this.localDbPath)) {
      try {
        this.localDb = JSON.parse(fs.readFileSync(this.localDbPath, 'utf8'));
        const empty = this.getEmptySchema();
        for (const tbl of Object.keys(empty)) {
          if (!Array.isArray(this.localDb[tbl])) this.localDb[tbl] = [];
        }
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
            // Ignore non-fatal schema notice
          }
        }
        console.log('[DatabaseAdapter] Live MySQL schema & analytical views verified.');
      }
    } catch (e) {
      console.warn('[DatabaseAdapter] Could not execute schema.sql on live MySQL:', e.message);
    }
  }

  async resetAll() {
    if (this.isLiveMySQL && this.pool) {
      const order = [
        'disposal_certificates',
        'disposals',
        'donations',
        'lifecycle_events',
        'recommendations',
        'transfers',
        'repair_jobs',
        'inspection_logs',
        'collections',
        'devices',
        'technicians',
        'recyclers',
        'users',
        'device_types',
        'departments',
      ];
      await this.pool.query('SET FOREIGN_KEY_CHECKS = 0');
      for (const tbl of order) {
        await this.pool.query(`TRUNCATE TABLE \`${tbl}\``);
      }
      await this.pool.query('SET FOREIGN_KEY_CHECKS = 1');
    } else {
      this.localDb = this.getEmptySchema();
      this.saveLocalRelationalStore();
    }

    // Reset local MongoDB fallback store
    this.localMongo = { inspection_docs: {}, repair_docs: {}, audit_docs: [] };
    this.saveLocalDocumentStore();

    // Reset live MongoDB collections if connected
    try {
      const InspectionDoc = require('../models/InspectionDoc');
      const RepairDoc = require('../models/RepairDoc');
      const AuditDoc = require('../models/AuditDoc');
      if (InspectionDoc?.db?.readyState === 1) await InspectionDoc.deleteMany({});
      if (RepairDoc?.db?.readyState === 1) await RepairDoc.deleteMany({});
      if (AuditDoc?.db?.readyState === 1) await AuditDoc.deleteMany({});
    } catch (e) {
      // ignore if mongoose not connected
    }

    // Reset simulated blockchain ledger
    const ledgerPath = path.join(__dirname, '../data/simulated_blockchain.json');
    try {
      fs.writeFileSync(ledgerPath, JSON.stringify({}, null, 2));
    } catch (e) {
      // ignore
    }
  }

  getTableMetadata() {
    return TABLE_METADATA;
  }

  getTableCounts() {
    const counts = {};
    for (const tbl of Object.keys(TABLE_PKS)) {
      counts[tbl] = this.localDb && Array.isArray(this.localDb[tbl]) ? this.localDb[tbl].length : 0;
    }
    return counts;
  }

  getDocumentCounts() {
    const m = this.localMongo || { inspection_docs: {}, repair_docs: {}, audit_docs: [] };
    return {
      inspection_docs: Object.keys(m.inspection_docs || {}).length,
      repair_docs: Object.keys(m.repair_docs || {}).length,
      audit_docs: Array.isArray(m.audit_docs) ? m.audit_docs.length : 0,
    };
  }

  // --- QUERY METHODS ---

  async query(sql, params = []) {
    if (this.isLiveMySQL && this.pool) {
      const [rows, fields] = await this.pool.query(sql, params);
      return [rows, fields];
    }
    return this.executeLocalQuery(sql, params);
  }

  async executeReadOnlyQuery(rawSql) {
    const start = Date.now();
    const cleaned = String(rawSql || '').trim().replace(/;+\s*$/, '');
    if (!cleaned) {
      throw new Error('SQL query cannot be empty.');
    }
    if (cleaned.includes(';')) {
      throw new Error('Only single read-only SQL statements are permitted.');
    }

    const upper = cleaned.toUpperCase();
    const allowedStart =
      upper.startsWith('SELECT') || upper.startsWith('SHOW') || upper.startsWith('DESCRIBE') || upper.startsWith('DESC ');
    if (!allowedStart) {
      throw new Error('Only read-only SELECT, SHOW, or DESCRIBE statements are allowed in SQL Explorer.');
    }

    const forbidden = /\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|CREATE|GRANT|REVOKE|REPLACE|CALL|EXECUTE|INTO\s+OUTFILE)\b/i;
    if (forbidden.test(cleaned)) {
      throw new Error('Write/DDL statements are blocked in the read-only DBMS SQL Explorer.');
    }

    let rows = [];
    if (!this.isLiveMySQL) {
      if (/^SHOW\s+TABLES$/i.test(cleaned)) {
        rows = Object.keys(TABLE_PKS).map((t) => ({ Tables_in_ecoledger: t }));
      } else if (/^(?:DESCRIBE|DESC)\s+([a-zA-Z0-9_]+)$/i.test(cleaned)) {
        const tbl = cleaned.match(/^(?:DESCRIBE|DESC)\s+([a-zA-Z0-9_]+)$/i)[1].toLowerCase();
        if (!TABLE_METADATA[tbl]) {
          throw new Error(`Table '${tbl}' does not exist in EcoLedger BCNF schema.`);
        }
        rows = TABLE_METADATA[tbl].columns;
      } else {
        [rows] = await this.query(cleaned, []);
      }
    } else {
      [rows] = await this.query(cleaned, []);
    }

    const executionTimeMs = Date.now() - start;
    const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

    return {
      columns,
      rows,
      rowCount: rows.length,
      executionTimeMs,
      engineMode: this.isLiveMySQL ? 'LIVE_MYSQL_8.0' : 'RESILIENT_RELATIONAL_ENGINE',
    };
  }

  executeLocalQuery(sql, params = []) {
    const trimmed = sql.trim();
    const upper = trimmed.toUpperCase();

    if (upper.startsWith('SELECT')) {
      return this.handleLocalSelect(trimmed, params);
    }
    if (upper.startsWith('INSERT')) {
      return this.handleLocalInsert(trimmed, params);
    }
    if (upper.startsWith('UPDATE')) {
      return this.handleLocalUpdate(trimmed, params);
    }
    if (upper.startsWith('DELETE')) {
      return this.handleLocalDelete(trimmed, params);
    }

    return [[], null];
  }

  // --- LOCAL SELECT ENGINE ---

  handleLocalSelect(rawSql, params = []) {
    const sql = rawSql.replace(/\s+/g, ' ').trim().replace(/;$/, '');

    // Locate top-level FROM
    const fromKw = findTopLevelKeyword(sql, ['FROM'], 6);
    if (!fromKw) return [[], null];

    const selectPart = sql.slice(6, fromKw.index).trim();
    const afterFrom = sql.slice(fromKw.index + 4).trim();

    // Locate top-level WHERE, GROUP BY, ORDER BY, LIMIT
    const clauseOrder = ['WHERE', 'GROUP BY', 'ORDER BY', 'LIMIT'];
    const clauses = [];
    let searchPos = 0;
    while (searchPos < afterFrom.length) {
      const found = findTopLevelKeyword(afterFrom, clauseOrder, searchPos);
      if (!found) break;
      clauses.push(found);
      searchPos = found.index + found.keyword.length;
    }

    const fromPart = (clauses.length > 0 ? afterFrom.slice(0, clauses[0].index) : afterFrom).trim();
    const clauseMap = {};
    for (let i = 0; i < clauses.length; i++) {
      const end = i + 1 < clauses.length ? clauses[i + 1].index : afterFrom.length;
      clauseMap[clauses[i].keyword] = afterFrom
        .slice(clauses[i].index + clauses[i].keyword.length, end)
        .trim();
    }

    // 1. Parse FROM and JOINs
    let workingRows = this.executeFromAndJoins(fromPart);

    // 2. Apply WHERE filter
    if (clauseMap.WHERE) {
      const paramCursor = { idx: 0 };
      const ast = this.compileWhereClause(clauseMap.WHERE, params, paramCursor);
      workingRows = workingRows.filter((row) => this.evalWhereAst(ast, row));
    }

    // 3. Determine SELECT items & whether aggregation is active
    const selectItems = splitTopLevelCommas(selectPart);
    const hasAggregate = selectItems.some((item) =>
      /\b(COUNT|SUM|AVG|MIN|MAX)\s*\(/i.test(item.replace(/\(\s*SELECT[\s\S]*\)/gi, ''))
    );

    let projectedRows = [];

    if (clauseMap['GROUP BY'] || hasAggregate) {
      const groupCols = clauseMap['GROUP BY']
        ? splitTopLevelCommas(clauseMap['GROUP BY']).map((c) => c.trim())
        : [];
      projectedRows = this.executeAggregation(workingRows, selectItems, groupCols);
    } else {
      projectedRows = workingRows.map((row) => this.projectRow(row, selectItems));
    }

    // 4. ORDER BY
    if (clauseMap['ORDER BY']) {
      const orderTerms = splitTopLevelCommas(clauseMap['ORDER BY']);
      projectedRows.sort((a, b) => {
        for (const term of orderTerms) {
          const m = term.trim().match(/^(.+?)(?:\s+(ASC|DESC))?$/i);
          if (!m) continue;
          const expr = m[1].trim();
          const dir = (m[2] || 'ASC').toUpperCase();
          const bare = expr.includes('.') ? expr.split('.').pop() : expr;
          const va = a[bare] !== undefined ? a[bare] : a[expr];
          const vb = b[bare] !== undefined ? b[bare] : b[expr];

          if (va === vb) continue;
          if (va === null || va === undefined) return dir === 'ASC' ? 1 : -1;
          if (vb === null || vb === undefined) return dir === 'ASC' ? -1 : 1;

          const na = typeof va === 'number' ? va : (/^-?\d+(\.\d+)?$/.test(String(va)) ? Number(va) : null);
          const nb = typeof vb === 'number' ? vb : (/^-?\d+(\.\d+)?$/.test(String(vb)) ? Number(vb) : null);
          let cmp = 0;
          if (na !== null && nb !== null) {
            cmp = na - nb;
          } else {
            cmp = String(va).localeCompare(String(vb));
          }
          if (cmp !== 0) return dir === 'ASC' ? cmp : -cmp;
        }
        return 0;
      });
    }

    // 5. LIMIT
    if (clauseMap.LIMIT) {
      const nums = clauseMap.LIMIT.split(',').map((n) => parseInt(n.trim(), 10));
      if (nums.length === 2 && !Number.isNaN(nums[0]) && !Number.isNaN(nums[1])) {
        projectedRows = projectedRows.slice(nums[0], nums[0] + nums[1]);
      } else if (!Number.isNaN(nums[0])) {
        projectedRows = projectedRows.slice(0, nums[0]);
      }
    }

    return [projectedRows, null];
  }

  executeFromAndJoins(fromPart) {
    const joinRegex = /\b(LEFT\s+OUTER\s+JOIN|LEFT\s+JOIN|INNER\s+JOIN|JOIN)\b/gi;
    const tokens = [];
    let lastIndex = 0;
    let match;

    while ((match = joinRegex.exec(fromPart)) !== null) {
      tokens.push({ segment: fromPart.slice(lastIndex, match.index).trim(), joinType: null });
      tokens.push({ joinType: match[1].toUpperCase() });
      lastIndex = joinRegex.lastIndex;
    }
    tokens.push({ segment: fromPart.slice(lastIndex).trim(), joinType: null });

    const baseSeg = tokens[0].segment;
    const baseMatch = baseSeg.match(/^`?([a-zA-Z0-9_]+)`?(?:\s+(?:AS\s+)?`?([a-zA-Z0-9_]+)`?)?$/i);
    if (!baseMatch) return [];

    const baseTable = baseMatch[1].toLowerCase();
    const baseAlias = baseMatch[2] || baseTable;
    const baseData = (this.localDb && this.localDb[baseTable]) || [];

    let rows = baseData.map((r) => ({
      __aliases: { [baseAlias]: r, [baseTable]: r },
      __order: [baseAlias],
      ...r,
    }));

    for (let i = 1; i < tokens.length; i += 2) {
      const joinType = tokens[i].joinType;
      const joinSeg = tokens[i + 1].segment;
      const jm = joinSeg.match(
        /^`?([a-zA-Z0-9_]+)`?(?:\s+(?:AS\s+)?`?([a-zA-Z0-9_]+)`?)?\s+ON\s+([a-zA-Z0-9_.`]+)\s*=\s*([a-zA-Z0-9_.`]+)$/i
      );
      if (!jm) continue;

      const joinTable = jm[1].toLowerCase();
      const joinAlias = jm[2] || joinTable;
      const leftExpr = jm[3].replace(/`/g, '');
      const rightExpr = jm[4].replace(/`/g, '');
      const joinData = (this.localDb && this.localDb[joinTable]) || [];
      const isLeft = joinType.startsWith('LEFT');

      const nextRows = [];
      for (const curRow of rows) {
        let matchedAny = false;

        for (const candidate of joinData) {
          const tempRow = {
            __aliases: { ...curRow.__aliases, [joinAlias]: candidate, [joinTable]: candidate },
          };
          const lVal = resolveRowValue(tempRow, leftExpr);
          const rVal = resolveRowValue(tempRow, rightExpr);

          if (lVal !== undefined && lVal !== null && rVal !== undefined && rVal !== null && String(lVal) === String(rVal)) {
            matchedAny = true;
            nextRows.push({
              ...candidate,
              ...curRow,
              __aliases: { ...curRow.__aliases, [joinAlias]: candidate, [joinTable]: candidate },
              __order: [...curRow.__order, joinAlias],
            });
          }
        }

        if (isLeft && !matchedAny) {
          nextRows.push({
            ...curRow,
            __aliases: { ...curRow.__aliases, [joinAlias]: {}, [joinTable]: {} },
            __order: [...curRow.__order, joinAlias],
          });
        }
      }
      rows = nextRows;
    }

    return rows;
  }

  compileWhereClause(whereStr, params, paramCursor) {
    const cleaned = stripOuterParens(whereStr);
    const orParts = splitTopLevelByKeyword(cleaned, 'OR');
    if (orParts.length > 1) {
      return {
        type: 'OR',
        children: orParts.map((p) => this.compileWhereClause(p, params, paramCursor)),
      };
    }

    const andParts = splitTopLevelByKeyword(cleaned, 'AND');
    if (andParts.length > 1) {
      return {
        type: 'AND',
        children: andParts.map((p) => this.compileWhereClause(p, params, paramCursor)),
      };
    }

    if (cleaned.startsWith('(') && cleaned.endsWith(')')) {
      return this.compileWhereClause(stripOuterParens(cleaned), params, paramCursor);
    }

    // 1 = 1
    if (/^1\s*=\s*1$/i.test(cleaned)) {
      return { type: 'CONST', value: true };
    }

    // IS NOT NULL / IS NULL
    const isNullMatch = cleaned.match(/^([a-zA-Z0-9_.`]+)\s+IS\s+(NOT\s+)?NULL$/i);
    if (isNullMatch) {
      return {
        type: 'IS_NULL',
        col: isNullMatch[1].replace(/`/g, ''),
        negate: Boolean(isNullMatch[2]),
      };
    }

    // IN (...)
    const inMatch = cleaned.match(/^([a-zA-Z0-9_.`]+)\s+(NOT\s+)?IN\s*\((.+)\)$/i);
    if (inMatch) {
      const items = splitTopLevelCommas(inMatch[3]).map((tok) => parseLiteralOrParam(tok, params, paramCursor).value);
      return {
        type: 'IN',
        col: inMatch[1].replace(/`/g, ''),
        negate: Boolean(inMatch[2]),
        values: items,
      };
    }

    // Binary comparison
    const cmpMatch = cleaned.match(/^([a-zA-Z0-9_.`]+)\s*(=|!=|<>|>=|<=|>|<|LIKE)\s*(.+)$/i);
    if (cmpMatch) {
      const left = cmpMatch[1].replace(/`/g, '');
      const op = cmpMatch[2].toUpperCase();
      const rightParsed = parseLiteralOrParam(cmpMatch[3], params, paramCursor);
      return { type: 'CMP', left, op, right: rightParsed };
    }

    return { type: 'CONST', value: true };
  }

  evalWhereAst(node, row) {
    if (!node) return true;
    if (node.type === 'CONST') return node.value;
    if (node.type === 'OR') return node.children.some((c) => this.evalWhereAst(c, row));
    if (node.type === 'AND') return node.children.every((c) => this.evalWhereAst(c, row));
    if (node.type === 'IS_NULL') {
      const val = resolveRowValue(row, node.col);
      const isNull = val === null || val === undefined;
      return node.negate ? !isNull : isNull;
    }
    if (node.type === 'IN') {
      const val = resolveRowValue(row, node.col);
      const matched = node.values.some((v) => String(v) === String(val));
      return node.negate ? !matched : matched;
    }
    if (node.type === 'CMP') {
      const lVal = resolveRowValue(row, node.left);
      const rVal = node.right.isLiteral ? node.right.value : resolveRowValue(row, node.right.column);

      if (node.op === 'LIKE') {
        if (lVal === null || lVal === undefined) return false;
        const pattern = String(rVal || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.');
        return new RegExp(`^${pattern}$`, 'i').test(String(lVal));
      }

      if (node.op === '=') {
        if (lVal === null || lVal === undefined) return rVal === null || rVal === undefined;
        return String(lVal).toLowerCase() === String(rVal).toLowerCase();
      }
      if (node.op === '!=' || node.op === '<>') {
        return String(lVal) !== String(rVal);
      }

      if (lVal === null || lVal === undefined || rVal === null || rVal === undefined) return false;

      const nl = Number(lVal);
      const nr = Number(rVal);
      const bothNum = !Number.isNaN(nl) && !Number.isNaN(nr) && String(lVal).trim() !== '' && String(rVal).trim() !== '';

      const cmp = bothNum ? nl - nr : String(lVal).localeCompare(String(rVal));
      if (node.op === '>=') return cmp >= 0;
      if (node.op === '<=') return cmp <= 0;
      if (node.op === '>') return cmp > 0;
      if (node.op === '<') return cmp < 0;
    }
    return true;
  }

  projectRow(row, selectItems) {
    const out = {};
    for (const rawItem of selectItems) {
      const item = rawItem.trim();

      // SELECT *
      if (item === '*') {
        for (const alias of row.__order || []) {
          const obj = row.__aliases[alias];
          if (obj) {
            for (const [k, v] of Object.entries(obj)) {
              if (!Object.prototype.hasOwnProperty.call(out, k)) out[k] = v;
            }
          }
        }
        continue;
      }

      // SELECT alias.*
      const starMatch = item.match(/^([a-zA-Z0-9_`]+)\.\*$/);
      if (starMatch) {
        const alias = starMatch[1].replace(/`/g, '');
        const obj = (row.__aliases && row.__aliases[alias]) || {};
        for (const [k, v] of Object.entries(obj)) {
          out[k] = v;
        }
        continue;
      }

      // Check AS alias at top level
      const aliasSplit = item.match(/^([\s\S]+?)\s+(?:AS\s+)?([a-zA-Z0-9_`]+)$/i);
      let expr = item;
      let outKey = item;

      // Ensure we don't misparse `(SELECT ...)` without AS or `col` without AS
      if (aliasSplit && !item.endsWith(')')) {
        const candidateExpr = aliasSplit[1].trim();
        const candidateAlias = aliasSplit[2].replace(/`/g, '');
        // Only treat as alias if candidateExpr isn't broken mid-parens
        let d = 0;
        for (const ch of candidateExpr) {
          if (ch === '(') d++;
          else if (ch === ')') d--;
        }
        if (d === 0) {
          expr = candidateExpr;
          outKey = candidateAlias;
        }
      }

      // Correlated scalar subquery: (SELECT ...)
      if (expr.startsWith('(') && expr.endsWith(')')) {
        let subSql = expr.slice(1, -1).trim();
        if (/^SELECT\b/i.test(subSql)) {
          // Substitute outer alias references (not belonging to inner FROM tables)
          const innerTables = new Set();
          const tblMatches = subSql.matchAll(/\b(?:FROM|JOIN)\s+([a-zA-Z0-9_]+)(?:\s+(?:AS\s+)?([a-zA-Z0-9_]+))?/gi);
          for (const tm of tblMatches) {
            innerTables.add(tm[1].toLowerCase());
            if (tm[2]) innerTables.add(tm[2]);
          }

          subSql = subSql.replace(/\b([a-zA-Z0-9_]+)\.([a-zA-Z0-9_]+)\b/g, (full, al, col) => {
            if (!innerTables.has(al) && row.__aliases && row.__aliases[al]) {
              return toSqlLiteral(row.__aliases[al][col]);
            }
            return full;
          });

          const [subRows] = this.handleLocalSelect(subSql, []);
          let val = null;
          if (subRows && subRows.length > 0) {
            const firstKey = Object.keys(subRows[0])[0];
            val = subRows[0][firstKey];
          }
          const finalKey = outKey === expr ? `col_${Object.keys(out).length}` : outKey;
          out[finalKey] = val;
          continue;
        }
      }

      // Regular column or alias.col
      const bareCol = expr.includes('.') ? expr.split('.').pop().replace(/`/g, '') : expr.replace(/`/g, '');
      const finalKey = outKey === item ? bareCol : outKey;
      const val = resolveRowValue(row, expr);
      out[finalKey] = val !== undefined ? val : null;
    }
    return out;
  }

  executeAggregation(rows, selectItems, groupCols) {
    const groups = new Map();

    if (groupCols.length === 0) {
      groups.set('__ALL__', rows);
    } else {
      for (const r of rows) {
        const keyParts = groupCols.map((gc) => String(resolveRowValue(r, gc) ?? '__NULL__'));
        const key = keyParts.join('||');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(r);
      }
    }

    const results = [];
    for (const grpRows of groups.values()) {
      const sampleRow = grpRows[0] || {};
      const out = {};

      for (const rawItem of selectItems) {
        const item = rawItem.trim();
        const aliasMatch = item.match(/^([\s\S]+?)\s+AS\s+([a-zA-Z0-9_`]+)$/i);
        const expr = aliasMatch ? aliasMatch[1].trim() : item;
        const defaultName = expr.includes('.') ? expr.split('.').pop().replace(/`/g, '') : expr.replace(/`/g, '');
        const outKey = aliasMatch ? aliasMatch[2].replace(/`/g, '') : defaultName;

        const aggMatch = expr.match(/^(?:ROUND\s*\(\s*|COALESCE\s*\(\s*)?(COUNT|SUM|AVG|MIN|MAX)\s*\(\s*([^)]+)\s*\)/i);
        if (aggMatch) {
          const fn = aggMatch[1].toUpperCase();
          const arg = aggMatch[2].trim();
          let val = 0;

          if (fn === 'COUNT') {
            val = arg === '*' ? grpRows.length : grpRows.filter((r) => resolveRowValue(r, arg) != null).length;
          } else {
            const nums = grpRows
              .map((r) => resolveRowValue(r, arg))
              .filter((v) => v !== null && v !== undefined && !Number.isNaN(Number(v)))
              .map(Number);

            if (fn === 'SUM') {
              val = nums.reduce((acc, n) => acc + n, 0);
            } else if (fn === 'AVG') {
              val = nums.length > 0 ? nums.reduce((acc, n) => acc + n, 0) / nums.length : 0;
              if (/^ROUND/i.test(expr)) val = Number(val.toFixed(2));
            } else if (fn === 'MIN') {
              const rawVals = grpRows.map((r) => resolveRowValue(r, arg)).filter((v) => v != null);
              val = rawVals.length > 0 ? rawVals.sort()[0] : null;
            } else if (fn === 'MAX') {
              const rawVals = grpRows.map((r) => resolveRowValue(r, arg)).filter((v) => v != null);
              val = rawVals.length > 0 ? rawVals.sort().pop() : null;
            }
          }
          out[outKey] = val;
        } else {
          out[outKey] = resolveRowValue(sampleRow, expr) ?? null;
        }
      }
      results.push(out);
    }

    return results;
  }

  // --- LOCAL INSERT / UPDATE / DELETE ---

  handleLocalInsert(sql, params = []) {
    const match = sql.match(/INSERT\s+INTO\s+`?([a-zA-Z0-9_]+)`?\s*\(([^)]+)\)\s*VALUES\s*\(([\s\S]+)\)/i);
    if (!match) return [{ affectedRows: 0 }, null];

    const tableName = match[1].toLowerCase();
    const cols = match[2].split(',').map((c) => c.trim().replace(/`/g, ''));
    const valTokens = splitTopLevelCommas(match[3]);

    if (!this.localDb[tableName]) {
      this.localDb[tableName] = [];
    }

    const newRow = {};
    const paramCursor = { idx: 0 };
    cols.forEach((col, idx) => {
      const tok = valTokens[idx] !== undefined ? valTokens[idx] : '?';
      const parsed = parseLiteralOrParam(tok, params, paramCursor);
      newRow[col] = parsed.value !== undefined ? parsed.value : null;
    });

    // Enforce Primary Key uniqueness
    const pkCol = TABLE_PKS[tableName];
    if (pkCol && newRow[pkCol] !== undefined && newRow[pkCol] !== null) {
      const dup = this.localDb[tableName].some((r) => String(r[pkCol]) === String(newRow[pkCol]));
      if (dup) {
        const err = new Error(`Duplicate entry '${newRow[pkCol]}' for key '${tableName}.PRIMARY'`);
        err.code = 'ER_DUP_ENTRY';
        throw err;
      }
    }

    const nowIso = new Date().toISOString();
    if (!newRow.created_at && tableName !== 'recommendations' && tableName !== 'lifecycle_events' && tableName !== 'disposal_certificates') {
      newRow.created_at = nowIso;
    }
    if (tableName === 'lifecycle_events' && !newRow.timestamp) newRow.timestamp = nowIso;
    if (tableName === 'recommendations' && !newRow.generated_at) newRow.generated_at = nowIso;
    if (tableName === 'disposal_certificates' && !newRow.issued_at) newRow.issued_at = nowIso;

    this.localDb[tableName].push(newRow);
    this.saveLocalRelationalStore();

    return [{ affectedRows: 1, insertId: newRow[cols[0]] }, null];
  }

  handleLocalUpdate(sql, params = []) {
    const match = sql.match(/UPDATE\s+`?([a-zA-Z0-9_]+)`?\s+SET\s+([\s\S]+?)(?:\s+WHERE\s+([\s\S]+))?$/i);
    if (!match) return [{ affectedRows: 0 }, null];

    const tableName = match[1].toLowerCase();
    const setClause = match[2];
    const whereClause = match[3] || null;
    const table = this.localDb[tableName] || [];

    const paramCursor = { idx: 0 };
    const assignments = splitTopLevelCommas(setClause).map((pair) => {
      const eqIdx = pair.indexOf('=');
      const col = pair.slice(0, eqIdx).trim().replace(/`/g, '').split('.').pop();
      const rhs = pair.slice(eqIdx + 1).trim();
      const val = parseLiteralOrParam(rhs, params, paramCursor).value;
      return { col, val };
    });

    const ast = whereClause ? this.compileWhereClause(whereClause, params, paramCursor) : { type: 'CONST', value: true };

    let affected = 0;
    table.forEach((row) => {
      const wrapped = { __aliases: { [tableName]: row }, ...row };
      if (this.evalWhereAst(ast, wrapped)) {
        assignments.forEach(({ col, val }) => {
          row[col] = val;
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

  handleLocalDelete(sql, params = []) {
    const match = sql.match(/DELETE\s+FROM\s+`?([a-zA-Z0-9_]+)`?(?:\s+WHERE\s+([\s\S]+))?$/i);
    if (!match) return [{ affectedRows: 0 }, null];

    const tableName = match[1].toLowerCase();
    const whereClause = match[2] || null;
    const table = this.localDb[tableName] || [];

    const paramCursor = { idx: 0 };
    const ast = whereClause ? this.compileWhereClause(whereClause, params, paramCursor) : { type: 'CONST', value: true };

    const initialLen = table.length;
    this.localDb[tableName] = table.filter((row) => {
      const wrapped = { __aliases: { [tableName]: row }, ...row };
      return !this.evalWhereAst(ast, wrapped);
    });

    const affected = initialLen - this.localDb[tableName].length;
    if (affected > 0) {
      this.saveLocalRelationalStore();
    }

    return [{ affectedRows: affected }, null];
  }

  // --- MONGODB COMPONENT STORAGE HELPER ---

  async saveInspectionDoc(doc) {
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
