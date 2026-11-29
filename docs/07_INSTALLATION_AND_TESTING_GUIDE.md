# Installation, Deployment & Academic Demonstration Guide
## EcoLedger – Smart E-Waste Lifecycle & Disposal Management System
**Course:** Database Management Systems (CD252IA)  
**Authors:** Amogh H (1RV24CS032) & Brajesh Pai (1RV23CS068)  
**Department of Computer Science & Engineering, RV College of Engineering®**

---

## 1. Prerequisites & Environment

- **Operating System:** Windows 10/11, Ubuntu 20.04+, or macOS 12+
- **Runtime:** Node.js 18 LTS or Node.js 20+ (Node.js 23 supported)
- **Package Manager:** npm (v9+)
- **Databases (Optional Live / Dual-Mode):**
  - **MySQL 8.0:** If MySQL is installed locally, create database `ecoledger` and configure `.env`. If offline or not installed, the built-in **Resilient Relational Engine** executes all BCNF SQL queries out-of-the-box!
  - **MongoDB Atlas:** If a cluster connection string is available, set `MONGODB_URI` in `.env`. Otherwise, the local flexible document store activates automatically.

---

## 2. Quick-Start Setup Instructions

### Step 2.1: Clone and Navigate to Project
```bash
cd "c:\Users\amogh\DBMS project\Ecoledger"
```

### Step 2.2: Backend Configuration & Package Installation
```bash
cd backend
npm install
```
*(Optional: copy `.env.example` to `.env` if configuring a live MySQL or MongoDB cluster).*

### Step 2.3: Seed Database with Realistic Academic Data
```bash
npm run seed
```
This initializes all 6 departments, 8 device categories, 6 user accounts with bcrypt password hashes, 3 technicians, 3 authorized recyclers, 9 equipment records across every lifecycle phase, MongoDB documents, and an anchored Polygon blockchain certificate!

### Step 2.4: Execute Automated Integration Test Suite
```bash
npm test
```
Verifies all 10 core integration tests: health endpoint, JWT authentication, RBAC authorization, equipment registration, QR synthesis, technical inspection, explainable recommendation engine, repair work orders, Polygon blockchain certificate anchoring, tamper detection, and analytical reporting.

### Step 2.5: Frontend Setup
In a second terminal:
```bash
cd ../frontend
npm install
npm run build   # Verifies production build integrity
```

---

## 3. Running the Complete Application

### Start Backend API Server (Port 5000):
```bash
cd Ecoledger/backend
npm start
```
*Output will display:*
```
[DatabaseAdapter] Connected to Relational Engine (BCNF Compliant).
[EcoLedger API] Listening on http://localhost:5000
```

### Start Frontend Vite Development Server (Port 3000):
```bash
cd Ecoledger/frontend
npm run dev
```
Open **`http://localhost:3000`** in any web browser.

---

## 4. Academic Demonstration Walkthrough Script (For Examiners)

### 4.1 Login & Role-Based Authorization
1. Open `http://localhost:3000`.
2. Notice the **Quick Demo Role Switcher** cards:
   - Click **ADMIN** (`admin` / `admin123`) $\to$ Full governance, user accounts, and blockchain certification.
   - Click **TECHNICIAN** (`brajesh` / `tech123`) $\to$ Physical diagnostic inspections and repair work orders.
   - Click **VIEWER** (`hod_cse` / `viewer123`) $\to$ Permitted read-only audit oversight.

### 4.2 Executive Dashboard & Institutional KPIs
- Review the 8 metric cards: Total Equipment, Awaiting Inspection, Active Repairs, Polygon Anchored, Donated, Recycled, and Asset Valuation.
- Observe the **Recommendation Engine Outcomes** and **Department Device Holdings** distribution bars.

### 4.3 Equipment Registration & QR Label Generation
1. Navigate to **Register Equipment** from the sidebar.
2. Enter a new laptop (e.g. `Lenovo ThinkPad X1`, Serial: `LP-X1-8842`, Dept: `Computer Science & Engineering`).
3. Set Valuation (Rs. 45,000) and Condition Score (7/10).
4. Click **Register Equipment**.
5. Observe the synthesized scannable QR label and unique ID `DEV-2026-XXXX`.

### 4.4 Technical Inspection & Explainable Rule Hierarchy
1. Navigate to **Technical Inspection**.
2. Select an eligible equipment from the dropdown.
3. Observe live calculation of the **Repair-Cost / Value Ratio**:
   $$\text{Ratio} = \frac{\text{Estimated Repair Cost}}{\text{Estimated Residual Value}}$$
4. Check the **Battery Swelling Detected** toggle to observe the **Priority 1 Environmental Safety Override** trigger `SPECIAL DISPOSAL` regardless of asset value.
5. Uncheck the safety flag and enter Repair Cost = Rs. 3,500 on a Rs. 30,000 unit $\to$ Engine evaluates ratio ($11.7\% < 40\%$) and outputs `REPAIR`.
6. Submit inspection $\to$ Explainable rationale modal details the exact logic and factors evaluated.

### 4.5 Repair & Overhaul Lifecycle Management
1. Navigate to **Repair & Overhaul**.
2. View existing active jobs. Click **Update Status** on an in-progress job.
3. Set status to `COMPLETED`, record replaced components, and submit.
4. Notice the device status automatically transitions to `REPAIRED` in the database.

### 4.6 Certified Disposal & Polygon Blockchain Anchoring
1. Navigate to **Disposal & Recycling**.
2. Click **Anchor New Disposal Proof**.
3. Select an eligible end-of-life device (e.g. `DEV-2026-0003` or `DEV-2026-0004`).
4. Select authorized recycler `CleanEwaste Management Ltd` and approved method.
5. Click **Submit & Anchor on Blockchain**.
6. The system calculates the SHA-256 hash of the canonical JSON payload, submits it to the smart contract, and returns the transaction hash and block number!

### 4.7 Tamper-Evident Verification Demonstration
1. Navigate to **Blockchain Certificates**.
2. Click **Audit** on any certificate $\to$ Click **Verify Certificate on Blockchain**.
3. Notice the green **CERTIFICATE VERIFIED & AUTHENTIC** banner with network details.
4. Now, click **Simulate Altered / Tampered Hash Test** $\to$ Click **Verify**.
5. Observe the immediate red alert: **DISCREPANCY DETECTED: HASH MISMATCH**. This demonstrates cryptographic proof that unauthorized alteration of document records is mathematically impossible.
6. Click **PDF** to download and print the formal institutional certificate complete with embedded verification QR code.

### 4.8 Compliance Reports & CSV Export
1. Navigate to **Reports & Analytics**.
2. Apply department, category, or lifecycle filters.
3. Click **Export CSV** to download the auditable spreadsheet.
4. Click **Print Report** to generate a clean, institutional compliance document for university auditors.
