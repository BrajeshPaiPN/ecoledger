# RESTful API Specification
## EcoLedger – Smart E-Waste Lifecycle & Disposal Management System
**Course:** Database Management Systems (CD252IA)  
**Authors:** Amogh H (1RV24CS032) & Brajesh Pai (1RV23CS068)  
**Department of Computer Science & Engineering, RV College of Engineering®**

---

## 1. Overview & Protocol Standards

- **Base URL:** `http://localhost:5000/api`
- **Transport Protocol:** HTTP/1.1 with JSON payloads.
- **Authentication Scheme:** JWT Bearer Token transmitted in request headers:
  `Authorization: Bearer <JWT_TOKEN>`
- **Standard Response Envelope:**
  ```json
  {
    "success": true,
    "data": { ... },
    "error": null
  }
  ```

---

## 2. API Endpoints Directory

### 2.1 Authentication & Profile
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/login` | Public | Authenticates username/email & password. Returns JWT token and role. |
| `GET` | `/auth/me` | Authenticated | Retrieves current authenticated user profile and permissions. |
| `POST` | `/auth/logout` | Authenticated | Invalidates client session. |

### 2.2 Department Management
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/departments` | All Roles | Lists all institutional departments with current device counts. |
| `POST` | `/departments` | Admin | Registers a new academic or administrative department. |
| `PUT` | `/departments/:id` | Admin | Updates department contact person, building, or email. |
| `DELETE` | `/departments/:id` | Admin | Deletes department (blocked if devices currently assigned). |

### 2.3 Device Registry & Collection
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/devices` | All Roles | Lists devices with query filters (`department`, `category`, `status`, `search`). |
| `GET` | `/devices/types` | All Roles | Lists hardware categories, typical lifespans, and hazard classes. |
| `GET` | `/devices/:id` | All Roles | Retrieves complete device profile, specs, intake event, inspection, and history. |
| `POST` | `/devices` | Admin, Tech | Registers new hardware equipment, generates unique ID, and creates QR code. |

### 2.4 Device Inspection & Diagnostics
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/inspections` | Admin, Tech | Records technical conditions, battery health, and triggers rule engine. |
| `GET` | `/inspections/device/:id`| All Roles | Retrieves relational log + flexible MongoDB technical diagnostics doc. |

### 2.5 Smart Recommendation Engine
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/recommendations` | All Roles | Retrieves chronological log of all generated disposal recommendations. |
| `GET` | `/recommendations/device/:id`| All Roles | Retrieves latest recommendation and explainable reasoning for a device. |
| `POST` | `/recommendations/simulate`| All Roles | Interactive What-If sandbox to evaluate hypothetical inputs in real time. |

### 2.6 Repair & Refurbishment
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/repairs` | All Roles | Lists repair work orders (filterable by `status` and `technician_id`). |
| `GET` | `/repairs/:id` | All Roles | Retrieves repair job details and MongoDB QA bench stress test report. |
| `POST` | `/repairs` | Admin, Tech | Creates repair job and transitions device to `UNDER_REPAIR`. |
| `PUT` | `/repairs/:id/status` | Admin, Tech | Updates job to `COMPLETED` or `FAILED`, logs parts, and updates lifecycle. |

### 2.7 Custody Transfers
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/transfers` | All Roles | Lists physical location movements between labs and custody holders. |
| `POST` | `/transfers` | Admin, Tech | Records physical movement and appends to immutable event audit trail. |

### 2.8 Community Outreach Donations
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/donations` | All Roles | Lists all completed equipment handovers to schools and trusts. |
| `POST` | `/donations` | Admin | Records recipient details, representative handover, and marks `DONATED`. |

### 2.9 Authorized Recyclers
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/recyclers` | All Roles | Lists CPCB/SPCB certified recycling facilities and waste authorizations. |
| `POST` | `/recyclers` | Admin | Registers a new authorized recycling partner and license number. |

### 2.10 Certified Disposal & Blockchain Verification
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/disposals` | All Roles | Lists all finalized disposals with on-chain transaction hashes. |
| `POST` | `/disposals` | Admin | Anchors certificate hash to Polygon smart contract and closes record. |
| `GET` | `/certificates` | All Roles | Lists all issued disposal certificates and block verification statuses. |
| `POST` | `/certificates/verify` | Public | Compares candidate certificate hash against immutable on-chain anchor. |
| `GET` | `/certificates/:id/pdf` | Public | Streams official printable PDF certificate with embedded QR verification. |

### 2.11 Reports & Institutional Analytics
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/reports/summary` | All Roles | Computes dashboard KPIs, status breakdowns, and asset valuations. |
| `GET` | `/reports/lifecycle` | All Roles | Filterable tabular report with CSV export for environmental compliance. |
