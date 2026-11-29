# EcoLedger System Architecture Specification
## Smart E-Waste Lifecycle & Disposal Management System
**Institution:** RV College of Engineering®, Bengaluru  
**Department:** Computer Science & Engineering (CD252IA - DBMS Project)  
**Authors:** Amogh H (1RV24CS032) & Brajesh Pai (1RV23CS068)  

---

## 1. Executive Architecture Summary

EcoLedger is an enterprise-grade, hybrid database web application designed to track electronic assets across their institutional lifecycle: registration, collection, technical inspection, explainable disposal recommendation, repair and refurbishment, internal transfer, community donation, and certified blockchain-backed recycling.

The platform addresses three core limitations identified in conventional institutional e-waste management:
1. **Spreadsheet Fragmentation:** Loss of per-device chronological custody and repair records.
2. **Schema Inelasticity:** Heterogeneous device inspections (e.g. servers vs. smartphones vs. CRT monitors) forced into rigid relational tables or unindexed spreadsheets.
3. **Disposal Document Tampering:** Paper or static PDF certificates of recycling that lack independent, tamper-evident cryptographic proof.

---

## 2. Three-Tier Hybrid Architecture

```
                                  PRESENTATION TIER
                   ┌──────────────────────────────────────────────┐
                   │     React 18 + Vite (SPA Web Application)    │
                   │  - 14 Institutional Views (Admin, Tech, View) │
                   │  - Live Status Badges & Asset QR Labeling    │
                   │  - On-Chain Verification & Decision Sandbox  │
                   └──────────────────────┬───────────────────────┘
                                          │ Axios HTTP (Bearer JWT)
                                          ▼
                                   APPLICATION TIER
                   ┌──────────────────────────────────────────────┐
                   │          Node.js 18 LTS + Express.js         │
                   │  - JWT & Role-Based Access Control (RBAC)    │
                   │  - Lifecycle State Machine & Event Auditor   │
                   │  - Explainable Rule Recommendation Engine    │
                   │  - PDFKit + QRCode Certificate Synthesizer   │
                   │  - Ethers.js 6.x Web3 Testnet Provider       │
                   └──────────────┬───────────────┬───────────────┘
                                  │               │
            ┌─────────────────────┴───────┐       │
            ▼                             ▼       ▼
   ┌───────────────────┐        ┌───────────────────┐        ┌───────────────────┐
   │     DATA TIER     │        │     DATA TIER     │        │     LEDGER TIER   │
   │     MySQL 8.0     │        │   MongoDB Atlas   │        │  Polygon Testnet  │
   │  BCNF Relational  │        │   Flexible Docs   │        │  Smart Contract   │
   │  - Users & Roles  │        │  - Inspections    │        │  - SHA-256 Hashes │
   │  - Departments    │        │  - Diagnostics    │        │  - Tamper Proof   │
   │  - Device Records │        │  - Part Details   │        │  - Block Audits   │
   │  - Repair Orders  │        │  - QA Checklists  │        │  - Web3 Anchor    │
   │  - Disposals      │        │  - Audit Snapshots│        │                   │
   └───────────────────┘        └───────────────────┘        └───────────────────┘
```

---

## 3. Storage Strategy & Justification

| Layer | Technology | Storage Scope | Architectural Justification |
| :--- | :--- | :--- | :--- |
| **Relational Core** | MySQL 8.0 (InnoDB) | Normalized structured transactions: `devices`, `departments`, `users`, `repairs`, `transfers`, `disposals`, `recommendations`. | Guarantees ACID compliance, referential integrity (foreign keys), strict BCNF normalization, and eliminates data anomalies. |
| **Document Store** | MongoDB Atlas M0 | Heterogeneous inspection telemetry, hardware specs (CPU/RAM/storage/battery), component checklists, and thermal stress logs. | Accommodates variable hardware configurations across laptops, servers, power supplies, and smartphones without altering SQL schemas. Linked cleanly via `device_id`. |
| **Decentralized Ledger**| Polygon Amoy (PoS) | Cryptographic SHA-256 hashes of canonical disposal certificates and immutable event references. | Provides tamper-evident verification for regulatory compliance (CPCB/KSPCB E-Waste Rules 2022). Eliminates reliance on institutional honesty alone. |

---

## 4. Lifecycle State Machine

Device status transitions are enforced by the server-side `LifecycleService` state machine:

```
[ REGISTERED ] ──► [ COLLECTED ] ──► [ INSPECTED ]
                                            │
               ┌────────────────────────────┼────────────────────────────┐
               ▼                            ▼                            ▼
        [ UNDER_REPAIR ]             [ DONATED ] (Terminal)       [ READY_FOR_DISPOSAL ]
               │                                                         │
               ▼                                            ┌────────────┴────────────┐
         [ REPAIRED ]                                       ▼                         ▼
               │                                      [ RECYCLED ]           [ SPECIAL_DISPOSAL ]
               └──────────► Reused / Reallocated       (Terminal)                 (Terminal)
```

No device may transition into an outcome without recording:
- Timestamped lifecycle event in `lifecycle_events`.
- Performed-by user attribution.
- Cryptographic metadata hash.
- Flexible audit snapshot in MongoDB `audit_docs`.
