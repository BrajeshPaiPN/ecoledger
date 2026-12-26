# EcoLedger – Smart E-Waste Lifecycle & Disposal Management System

[![Node.js](https://img.shields.io/badge/Node.js-18_LTS-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://react.dev/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0_BCNF-orange.svg)](https://www.mysql.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas_M0-brightgreen.svg)](https://www.mongodb.com/)
[![Polygon](https://img.shields.io/badge/Polygon-Amoy_Testnet-purple.svg)](https://polygon.technology/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**EcoLedger** is an institutional, full-stack, academically presentable web platform developed for the Department of Computer Science & Engineering at RV College of Engineering® for the Database Management Systems (CD252IA) curriculum.

The system manages the complete lifecycle of electronic equipment—from collection and intake through inspection, explainable decision support, repair and refurbishment, internal transfer, community donation, and certified blockchain-backed recycling under the **India E-Waste (Management) Rules, 2022**.

---

## 🌟 Key Highlights & Architectural Strengths

- **Hybrid Multi-Database Architecture:**
  - **MySQL 8.0:** 15 normalized tables adhering strictly to **Boyce-Codd Normal Form (BCNF)** with `CHECK` constraints, candidate keys, referential integrity, and 3 analytical views (`vw_department_ewaste_summary`, `vw_device_full_lifecycle`, `vw_recycler_compliance_summary`), paired with a full SQL-capable Resilient Relational Fallback Engine.
  - **MongoDB Atlas (M0):** Flexible document store for heterogeneous device inspection telemetry, hardware specs, component checklists, and repair QA checklists linked by `device_id`.
- **Interactive DBMS & Live SQL Explorer:** Built-in schema catalog displaying all 15 BCNF tables with live row counts, PK/FK metadata, and a guarded read-only SQL Workbench (`SELECT`, `SHOW`, `DESCRIBE`) with 7 viva-ready analytical queries.
- **ESG, Urban Mining & Global Benchmarks:** Tracks CO₂e avoided, mature-tree equivalents, precious metals recovered (`Au`, `Ag`, `Cu`, `Al`, `Pd`), and CPCB Schedule I EEE (`ITEW1`–`ITEW15`, `CEEW1`) compliance, benchmarked against the **UN Global E-waste Monitor 2024** (`22.3%` global recycling average) and **India CPCB E-Waste Rules 2022** (`70%` FY26–27 EPR target).
- **Rich 60-Device Institutional Dataset:** Pre-seeded across 10 academic departments, 8 hardware categories, 5 licensed recyclers, and 12 months (`Dec 2025 – Nov 2026`) with real PNG QR codes and 13 Polygon-anchored disposal certificates.
- **Polygon Smart Contract (Real EVM Execution, Zero Simulation):** `EcoLedgerDisposalRegistry.sol` executes genuine on-chain `recordDisposal`, `verifyCertificate`, and `revokeCertificate` transactions via Ethers.js v6 + Hardhat (running immediately on a real local EVM node on Chain ID `31337`, or 1-command deployment to **Polygon Amoy Testnet** Chain ID `80002` with MetaMask browser signing & PolygonScan verification links).
- **Explainable Recommendation Engine:** 6-tier deterministic rule hierarchy where human and environmental safety overrides (swollen batteries, chemical leaks) precede financial reuse evaluations.
- **Role-Based Access Control (RBAC):** Server-enforced permissions for `ADMIN`, `TECHNICIAN`, and `VIEWER`.
- **Comprehensive Institutional Frontend:** 15 complete views built with React 18, Vite, interactive zero-dependency SVG charts (Donut, 12-Month Trend Area, Department Bars, Benchmark Gauge), QR code generator, and PDF certificate export.

---

## 📁 Repository Structure

```
Ecoledger/
├── backend/                        # Node.js 18 LTS + Express 4.x REST API
│   ├── config/                     # Contract ABI & DB configuration
│   ├── controllers/                # 12 Modular business logic controllers
│   ├── database/                   # BCNF schema.sql, dbAdapter, and seed runner
│   ├── middleware/                 # JWT authentication & RBAC authorization
│   ├── models/                     # Mongoose models (InspectionDoc, RepairDoc, AuditDoc)
│   ├── routes/                     # REST API routing definitions
│   ├── services/                   # Recommendation engine, blockchain & certificates
│   ├── tests/                      # Automated 10-point integration test suite
│   ├── package.json
│   └── server.js                   # Application entry point
├── frontend/                       # React 18 + Vite Web Application
│   ├── src/
│   │   ├── components/             # Navbar, Sidebar, Badge, Modal, QR viewer
│   │   ├── context/                # AuthContext (JWT session management)
│   │   ├── pages/                  # 14 Full institutional pages/views
│   │   ├── services/               # Axios API client
│   │   ├── App.jsx
│   │   ├── index.css               # EcoLedger design system
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── contracts/                      # Solidity Smart Contracts
│   └── EcoLedgerDisposalRegistry.sol
├── blockchain/                     # Hardhat deployment scripts and config
├── docs/                           # Comprehensive Academic Project Documentation
│   ├── 01_SYSTEM_ARCHITECTURE.md
│   ├── 02_BCNF_NORMALIZATION_PROOF.md
│   ├── 03_ER_AND_DFD_SPECIFICATION.md
│   ├── 04_SMART_DISPOSAL_ALGORITHM.md
│   ├── 05_BLOCKCHAIN_AND_SMART_CONTRACT.md
│   ├── 06_API_SPECIFICATION.md
│   └── 07_INSTALLATION_AND_TESTING_GUIDE.md
└── README.md
```

---

## 🚀 Quick Start Guide

### 1. Real EVM Blockchain Node & Contract Deployment
Start the real local EVM node (Chain ID `31337`), deploy `EcoLedgerDisposalRegistry.sol`, and seed 60 devices + 13 on-chain certificates:
```bash
# Terminal 1: Start real local EVM node on http://127.0.0.1:8545
cd blockchain
npm install
npm run compile
npm run node

# Terminal 2: Deploy Solidity contract & sync ABI + .env
cd blockchain
npm run deploy:local
```

To deploy to **Live Polygon Amoy Testnet (Chain ID 80002)**:
```bash
cd blockchain
npm run wallet:generate   # generates a wallet; fund with free test POL at https://faucet.polygon.technology/
# Put DEPLOYER_PRIVATE_KEY & POLYGON_RPC_URL=https://rpc-amoy.polygon.technology in backend/.env
npm run deploy:amoy
```

### 2. Backend Setup & Database Seed
```bash
cd backend
npm install
npm run seed     # Seeds 10 departments, 60 devices, MongoDB docs & 13 real on-chain certificates
npm test         # Runs automated 15-point integration test suite (100% pass)
npm start        # Starts API server on http://localhost:5000
```

### 3. Frontend Launch
In a new terminal:
```bash
cd frontend
npm install
npm run dev      # Starts React Vite client on http://localhost:3000
```

### 3. Demo Credentials
The login screen features an instant **Quick Demo Role Switcher**:
- **ADMIN:** `admin` / `admin123` (Full system governance, user accounts, and blockchain certification)
- **TECHNICIAN:** `brajesh` / `tech123` (Hardware inspections, repair orders, and QA tests)
- **VIEWER:** `hod_cse` / `viewer123` (Auditor & department read-only oversight)

---

## 📚 Complete Project Documentation in `/docs`

Detailed reports prepared for academic submission and examination:
1. [01_SYSTEM_ARCHITECTURE.md](docs/01_SYSTEM_ARCHITECTURE.md) – Three-tier hybrid architecture and multi-store justification.
2. [02_BCNF_NORMALIZATION_PROOF.md](docs/02_BCNF_NORMALIZATION_PROOF.md) – Mathematical proofs that every relation satisfies Boyce-Codd Normal Form.
3. [03_ER_AND_DFD_SPECIFICATION.md](docs/03_ER_AND_DFD_SPECIFICATION.md) – Chen ER model and DFD Level 0, 1, and 2 decompositions.
4. [04_SMART_DISPOSAL_ALGORITHM.md](docs/04_SMART_DISPOSAL_ALGORITHM.md) – Formulations of Repair-Cost/Value ratio and 6-tier decision hierarchy.
5. [05_BLOCKCHAIN_AND_SMART_CONTRACT.md](docs/05_BLOCKCHAIN_AND_SMART_CONTRACT.md) – Solidity contract details, Polygon testnet integration, and tamper detection.
6. [06_API_SPECIFICATION.md](docs/06_API_SPECIFICATION.md) – Complete RESTful API contracts and response schemas.
7. [07_INSTALLATION_AND_TESTING_GUIDE.md](docs/07_INSTALLATION_AND_TESTING_GUIDE.md) – Step-by-step examiner walkthrough and viva demonstration script.
