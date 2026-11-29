# ER Diagram and Data Flow Diagrams (DFD) Specification
## EcoLedger – Smart E-Waste Lifecycle & Disposal Management System
**Course:** Database Management Systems (CD252IA)  
**Authors:** Amogh H (1RV24CS032) & Brajesh Pai (1RV23CS068)  
**Department of Computer Science & Engineering, RV College of Engineering®**

---

## 1. Chen-Notation Entity-Relationship (ER) Model

The EcoLedger conceptual schema is formalized using Chen notation, representing 11 primary business entities plus authentication, audit trail, and blockchain certificate anchors.

```
                           ┌─────────────────┐
                           │   DEPARTMENT    │
                           └────────┬────────┘
                                    │ 1
                                    │ OWNS
                                    │ M
                           ┌────────┴────────┐              ┌─────────────────┐
                           │     DEVICE      │──────1:1─────│   COLLECTION    │
                           └────────┬────────┘ (COLLECTED)  └─────────────────┘
                                    │
       ┌──────────────┬─────────────┼──────────────┬──────────────┬──────────────┐
       │ 1            │ 1           │ 1            │ 1            │ 1            │ 1
       │ HAS          │ UNDERGOES   │ TRANSFERRED  │ HAS          │ DONATED      │ FINALLY
       │ M            │ M           │ M            │ M            │ 0..1         │ 0..1
┌──────┴──────┐┌──────┴──────┐┌─────┴──────┐┌──────┴──────┐┌──────┴──────┐┌──────┴──────┐
│ INSPECTION  ││ REPAIR_JOB  ││  TRANSFER  ││RECOMMENDATN ││   DONATION   ││   DISPOSAL   │
└─────────────┘└──────┬──────┘└────────────┘└─────────────┘└─────────────┘└──────┬──────┘
                      │ M                                                        │ M
                      │ ASSIGNED                                                 │ HANDLED
                      │ 1                                                        │ 1
               ┌──────┴──────┐                                            ┌──────┴──────┐
               │ TECHNICIAN  │                                            │  RECYCLER   │
               └─────────────┘                                            └─────────────┘
```

### 1.1 Key Entities and Cardinalities
- **`DEPARTMENT` to `DEVICE` (1:N):** A department owns many devices; each device belongs to one originating department.
- **`DEVICE_TYPE` to `DEVICE` (1:N):** A category classifies multiple devices; each device has one hardware type.
- **`DEVICE` to `COLLECTION` (1:1):** Each registered device has exactly one entry collection record.
- **`DEVICE` to `INSPECTION_LOG` (1:N):** A device can undergo multiple inspections over its lifespan.
- **`DEVICE` to `REPAIR_JOB` (1:N):** A device can have multiple sequential repair jobs.
- **`TECHNICIAN` to `REPAIR_JOB` (1:N):** A technician is assigned to multiple repair jobs.
- **`DEVICE` to `TRANSFER` (1:N):** A device can have multiple custody/location movements.
- **`DEVICE` to `RECOMMENDATION` (1:N):** Multiple recommendations can be generated following each inspection.
- **`DEVICE` to `DONATION` (1:0..1):** A device reaches at most one terminal donation outcome.
- **`DEVICE` to `DISPOSAL` (1:0..1):** A device reaches at most one terminal recycling/disposal outcome.
- **`RECYCLER` to `DISPOSAL` (1:N):** An authorized recycler handles multiple certified disposals.
- **`DISPOSAL` to `DISPOSAL_CERTIFICATE` (1:1):** Each certified disposal maps to one anchored certificate.

---

## 2. Data Flow Diagram (DFD) Level 0: Context Diagram

```
  +------------------+  Device registration & collection info  +--------------------------------+
  | DEPARTMENT STAFF | ──────────────────────────────────────► |                                |
  |                  | ◄────────────────────────────────────── |                                |
  +------------------+     Registration & lifecycle status      |                                |
                                                                |                                |
  +------------------+     User, department & policy admin     |                                |
  |      ADMIN       | ──────────────────────────────────────► |                                |
  |                  | ◄────────────────────────────────────── |                                |
  +------------------+   Management reports & audit results     |                                |
                                                                |                                |
  +------------------+    Inspection & repair findings          |             0.0                |
  |    TECHNICIAN    | ──────────────────────────────────────► |                                |
  |                  | ◄────────────────────────────────────── |           ECOLEDGER            |
  +------------------+    Device assignments & recommendations  |         SMART E-WASTE          |
                                                                |      MANAGEMENT PLATFORM       |
  +------------------+   Authorized recycling handover          |                                |
  |   AUTH RECYCLER  | ◄────────────────────────────────────── |                                |
  |                  | ──────────────────────────────────────► |                                |
  +------------------+    Handover & processing confirmation    |                                |
                                                                |                                |
  +------------------+    Donation & equipment details          |                                |
  |    RECIPIENT     | ◄────────────────────────────────────── |                                |
  |                  | ──────────────────────────────────────► |                                |
  +------------------+    Donation receipt acceptance           |                                |
                                                                |                                |
  +------------------+    Certificate hash submission           |                                |
  | POLYGON TESTNET  | ◄────────────────────────────────────── |                                |
  |  SMART CONTRACT  | ──────────────────────────────────────► |                                |
  +------------------+    Transaction receipt & block confirm   +--------------------------------+
```

---

## 3. DFD Level 1: System Decomposition

Seven major processes coordinate across 10 defined data stores:

| Process ID | Name | Principal Data Stores Accessed | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **1.0** | Authenticate & Manage Users | **D1** User & Role (MySQL) | Verify credentials, issue JWT, enforce role authorization (Admin, Tech, Viewer). |
| **2.0** | Register Device & Manage Collection | **D2** Department (MySQL), **D3** Device Registry (MySQL), **D4** Lifecycle Events (MySQL) | Generate unique ID, validate serial numbers, synthesize QR code, record intake. |
| **3.0** | Inspect Device & Recommend Action | **D3** Device Registry (MySQL), **D5** Inspection Docs (MongoDB), **D6** Recommendation Log (MySQL), **D7** Repair History (MySQL) | Capture hardware telemetry, evaluate explainable decision hierarchy, output action. |
| **4.0** | Manage Repair & Lifecycle Transfers | **D3** Device Registry (MySQL), **D5** Repair Docs (MongoDB), **D7** Repair Records (MySQL), **D4** Lifecycle Events (MySQL) | Issue work orders, assign technicians, track replaced parts, benchmark stress tests. |
| **5.0** | Manage Donation & Disposal | **D3** Device Registry (MySQL), **D8** Donation & Disposal Records (MySQL), **D4** Lifecycle Events (MySQL) | Record recipient handovers, verify recycler permits, transition to terminal status. |
| **6.0** | Maintain Audit Trail & Verification | **D4** Lifecycle Events (MySQL), **D8** Disposal Records (MySQL), **D9** Audit Trail (MongoDB), **D10** Certificate Metadata (MySQL), **Polygon Testnet** | Canonical SHA-256 payload hashing, smart contract anchoring, tamper-verification. |
| **7.0** | Generate Reports & Insights | **D3** to **D10** (All Stores) | Institutional KPI analytics, department distribution, repair expenditure, compliance exports. |

---

## 4. DFD Level 2 Detailed Decompositions

### 4.1 Process 2.0: Register Device & Manage Collection
- **2.1 Validate Registration Payload:** Verifies mandatory fields (serial, make, model, type, dept).
- **2.2 Check Unique Serial Number:** Queries D3 to prevent duplicate asset records.
- **2.3 Generate Device ID & QR Code:** Synthesizes `DEV-YYYY-XXXX` and high-density QR vector.
- **2.4 Record Device Profile & Collection Event:** Appends row to D3 and D4.

### 4.2 Process 3.0: Inspect Device & Recommend Action
- **3.1 Retrieve Device Profile & History:** Pulls age, registered value, and previous repair jobs.
- **3.2 Capture & Validate Inspection:** Records condition grades (physical, functional, battery).
- **3.3 Store Inspection Evidence:** Persists flexible hardware schema in MongoDB D5.
- **3.4 Evaluate Lifecycle Decision Rules:** Computes Repair-Cost/Value Ratio and safety checks.
- **3.5 Record Recommendation & Explanation:** Writes explainable rationale to D6.

### 4.3 Process 4.0: Manage Repair & Transfers
- **4.1 Create Work Order:** Dispatches job to assigned technician in D7.
- **4.2 Record Replaced Components:** Logs spare part serial numbers, suppliers, and costs in MongoDB D5.
- **4.3 Execute Bench & QA Stress Tests:** Logs thermal traces and burn-in benchmarks.
- **4.4 Update Lifecycle State:** Transitions device to `REPAIRED` or `READY_FOR_DISPOSAL`.
- **4.5 Record Physical Movement:** Logs custody transfers in D7.

### 4.4 Process 5.0: Manage Donation & Disposal
- **5.1 Select Final Disposition Route:** Confirms eligibility based on engine recommendation.
- **5.2 Verify Authorized Recycler:** Confirms valid CPCB/SPCB permit in D8.
- **5.3 Record Transfer Handover:** Records donation or authorized recycling handover.
- **5.4 Transition to Terminal State:** Closes record to `DONATED`, `RECYCLED`, or `SPECIAL_DISPOSAL`.

### 4.5 Process 6.0: Audit Trail & Blockchain Certification
- **6.1 Detect Eligible Disposal Event:** Triggers upon certified recycler handover.
- **6.2 Prepare Canonical Record Payload:** Sorts keys and standardizes certificate JSON string.
- **6.3 Compute Cryptographic Hash:** Calculates SHA-256 digest `0x...` (32 bytes).
- **6.4 Submit Hash to Polygon Testnet:** Calls `recordDisposal(...)` on `EcoLedgerDisposalRegistry.sol`.
- **6.5 Store Transaction Reference:** Persists `txHash`, `blockNumber`, and timestamp in D10.
- **6.6 Verify Certificate Integrity:** Compares candidate hash against on-chain record for tamper audit.

### 4.6 Process 7.0: Reports & Lifecycle Insights
- **7.1 Accept & Validate Parameters:** Applies date, department, and category filters.
- **7.2 Retrieve Multi-Store Metrics:** Aggregates SQL inventory and MongoDB audit snapshots.
- **7.3 Analyze Disposition & Financial Trends:** Computes asset valuation vs repair cost totals.
- **7.4 Export Audit Reports:** Formats downloadable CSV and printable institutional compliance reports.
