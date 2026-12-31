const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const QRCode = require('qrcode');
const db = require('./dbAdapter');
const blockchainService = require('../services/blockchainService');
const recommendationEngine = require('../services/recommendationEngine');

async function makeQr(deviceId, serialNumber, brand, model, deptId) {
  const frontendBase = process.env.FRONTEND_URL || 'http://localhost:3000';
  return QRCode.toDataURL(
    `${frontendBase}/verify?device=${encodeURIComponent(deviceId)}`,
    { margin: 1, width: 180, color: { dark: '#0B192C', light: '#FFFFFF' } }
  );
}

function isoTs(monthStr, day = 12, hour = 10) {
  const dd = String(day).padStart(2, '0');
  const hh = String(hour).padStart(2, '0');
  return `${monthStr}-${dd} ${hh}:15:00`;
}

function isoDate(monthStr, day = 12) {
  return `${monthStr}-${String(day).padStart(2, '0')}`;
}

function sha256(str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}

async function runSeed() {
  console.log('[SeedRunner] Initializing database & blockchain adapters...');
  await db.init();
  const chainReady = await blockchainService.init();
  if (!chainReady) {
    throw new Error('Cannot seed without an active EVM node & deployed EcoLedgerDisposalRegistry contract.');
  }
  console.log('[SeedRunner] Resetting database stores for clean idempotent seed...');
  await db.resetAll();

  console.log('[SeedRunner] Generating bcrypt hashes...');
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const techPasswordHash = await bcrypt.hash('tech123', 10);
  const viewerPasswordHash = await bcrypt.hash('viewer123', 10);

  // 1. Departments (10)
  const departments = [
    ['DEPT-CSE', 'Computer Science & Engineering', 'CS Block, 3rd Floor', 'Dr. B. K. Srinivas', 'hod.cse@rvce.edu.in'],
    ['DEPT-ECE', 'Electronics & Communication', 'EC Block, 2nd Floor', 'Dr. K. V. Suresh', 'hod.ece@rvce.edu.in'],
    ['DEPT-MECH', 'Mechanical Engineering', 'Mech Block, Ground Floor', 'Dr. M. Krishna', 'hod.mech@rvce.edu.in'],
    ['DEPT-CIVIL', 'Civil Engineering', 'Civil Block, 1st Floor', 'Dr. Radhakrishna', 'hod.civil@rvce.edu.in'],
    ['DEPT-BIOTECH', 'Biotechnology', 'Biotech Block, 4th Floor', 'Dr. Vidya Niranjan', 'hod.biotech@rvce.edu.in'],
    ['DEPT-ADMIN', 'Central Administration & Estate Office', 'Administrative Block, Ground Floor', 'Mr. S. Ramesh', 'estate.office@rvce.edu.in'],
    ['DEPT-ISE', 'Information Science & Engineering', 'IS Block, 2nd Floor', 'Dr. M. Sagar', 'hod.ise@rvce.edu.in'],
    ['DEPT-EEE', 'Electrical & Electronics Engineering', 'EE Block, 1st Floor', 'Dr. R. Jayapal', 'hod.eee@rvce.edu.in'],
    ['DEPT-AIML', 'Artificial Intelligence & ML', 'AI Innovation Center, 4th Floor', 'Dr. S. Vijayalakshmi', 'hod.aiml@rvce.edu.in'],
    ['DEPT-LIB', 'Central Library & Digital Archives', 'Knowledge Center, 2nd Floor', 'Dr. P. Nagaraju', 'library@rvce.edu.in'],
  ];
  for (const d of departments) {
    await db.query(
      'INSERT INTO departments (dept_id, dept_name, building, contact_person, contact_email) VALUES (?, ?, ?, ?, ?)',
      d
    );
  }

  // 2. Device Types (8)
  const deviceTypes = [
    ['TYPE-LAPTOP', 'Laptop / Notebook', 4.5, 'CLASS-2-BATTERY', 'Portable computing devices with lithium-ion batteries and LED displays (CPCB ITEW3)'],
    ['TYPE-DESKTOP', 'Desktop PC Workstation', 6.0, 'CLASS-1-PCB', 'Tower desktops, motherboards, PSUs, and internal cooling systems (CPCB ITEW2)'],
    ['TYPE-SERVER', 'Rackmount Server', 5.0, 'CLASS-1-ENTERPRISE', 'High-density multi-CPU enterprise rack servers, RAID arrays, redundant PSUs (CPCB ITEW1)'],
    ['TYPE-MOBILE', 'Smartphone & Tablet', 3.0, 'CLASS-2-BATTERY', 'Handheld mobile devices, touchscreens, integrated lithium-polymer batteries (CPCB ITEW15)'],
    ['TYPE-PRINTER', 'Laser & Inkjet Printer', 5.0, 'CLASS-3-TONER', 'Office imaging devices, heavy toner residues, mechanical roller assemblies (CPCB ITEW6)'],
    ['TYPE-NETWORKING', 'Network Switch & Router', 7.0, 'CLASS-1-PCB', 'Managed enterprise Layer 2/3 switches, routers, and PoE equipment (CPCB ITEW9)'],
    ['TYPE-DISPLAY', 'Monitor & CRT Display', 6.0, 'CLASS-4-HEAVY-METALS', 'LCD/LED monitors and legacy CRT monitors with leaded glass funnel (CPCB CEEW1)'],
    ['TYPE-POWER', 'UPS & Power Equipment', 4.0, 'CLASS-5-HAZARDOUS', 'Uninterruptible power supplies, heavy sealed lead-acid (SLA) batteries (CPCB LSEEW-UPS)'],
  ];
  const typeMap = {};
  for (const t of deviceTypes) {
    typeMap[t[0]] = { type_id: t[0], category: t[1], typical_lifespan_years: t[2], hazard_class: t[3] };
    await db.query(
      'INSERT INTO device_types (type_id, category, typical_lifespan_years, hazard_class, description) VALUES (?, ?, ?, ?, ?)',
      t
    );
  }

  // 3. Users (10)
  const users = [
    ['USR-001', 'admin', 'admin@ecoledger.rvce.edu.in', adminPasswordHash, 'ADMIN', 'Institutional System Administrator', 1],
    ['USR-002', 'brajesh', 'brajesh.tech@ecoledger.rvce.edu.in', techPasswordHash, 'TECHNICIAN', 'Brajesh Pai (Hardware Specialist)', 1],
    ['USR-003', 'amogh_tech', 'amogh.tech@ecoledger.rvce.edu.in', techPasswordHash, 'TECHNICIAN', 'Amogh H (Systems Technician)', 1],
    ['USR-004', 'priya_tech', 'priya.tech@ecoledger.rvce.edu.in', techPasswordHash, 'TECHNICIAN', 'Priya Rao (Network & Diagnostics)', 1],
    ['USR-005', 'hod_cse', 'hod.cse@rvce.edu.in', viewerPasswordHash, 'VIEWER', 'Dr. Srinivas (Head of CSE)', 1],
    ['USR-006', 'kspcb_auditor', 'auditor@kspcb.gov.in', viewerPasswordHash, 'VIEWER', 'KSPCB Environmental Auditor', 1],
    ['USR-007', 'kiran_tech', 'kiran.tech@ecoledger.rvce.edu.in', techPasswordHash, 'TECHNICIAN', 'Kiran Kumar (Power & Battery Tech)', 1],
    ['USR-008', 'meera_tech', 'meera.tech@ecoledger.rvce.edu.in', techPasswordHash, 'TECHNICIAN', 'Meera Nair (Display & Workstation Tech)', 1],
    ['USR-009', 'sneha_tech', 'sneha.tech@ecoledger.rvce.edu.in', techPasswordHash, 'TECHNICIAN', 'Sneha Kulkarni (QA & Refurbishment)', 1],
    ['USR-010', 'dean_academics', 'dean.academics@rvce.edu.in', viewerPasswordHash, 'VIEWER', 'Dr. K. N. Subramanya (Academic Oversight)', 1],
  ];
  for (const u of users) {
    await db.query(
      'INSERT INTO users (user_id, username, email, password_hash, role, full_name, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
      u
    );
  }

  // 4. Technicians (6)
  const technicians = [
    ['TECH-001', 'USR-002', 'DEPT-CSE', 'Brajesh Pai', 'Component Level Soldering & PCB Diagnostics', '+91-9845012341'],
    ['TECH-002', 'USR-003', 'DEPT-CSE', 'Amogh H', 'Server Hardware & Battery Safety Protocol', '+91-9845012342'],
    ['TECH-003', 'USR-004', 'DEPT-ECE', 'Priya Rao', 'Network Hardware & Firmware Diagnostics', '+91-9845012343'],
    ['TECH-004', 'USR-007', 'DEPT-EEE', 'Kiran Kumar', 'High-Voltage UPS & Lead-Acid Containment', '+91-9845012344'],
    ['TECH-005', 'USR-008', 'DEPT-ISE', 'Meera Nair', 'Workstation Refurbishment & Display Calibration', '+91-9845012345'],
    ['TECH-006', 'USR-009', 'DEPT-AIML', 'Sneha Kulkarni', 'GPU Node Diagnostics & QA Verification', '+91-9845012346'],
  ];
  for (const tech of technicians) {
    await db.query(
      'INSERT INTO technicians (technician_id, user_id, dept_id, name, specialization, contact_info) VALUES (?, ?, ?, ?, ?, ?)',
      tech
    );
  }

  // 5. Authorized Recyclers (5)
  const recyclers = [
    [
      'REC-001',
      'CleanEwaste Management Ltd',
      'CleanEwaste Green Technologies India',
      '+91-80-28394011 / info@cleanewaste.in',
      'KSPCB/REG/EW/2022/048',
      'Class 1 (PCB, Chips), Class 4 (CRT glass, Cadmium), Class 5 (Batteries)',
      'Plot 42, Peenya Industrial Area Phase II, Bengaluru 560058',
      1,
    ],
    [
      'REC-002',
      'GreenMatrix Solutions',
      'GreenMatrix Circular Economy Pvt Ltd',
      '+91-80-67123900 / operations@greenmatrix.org',
      'CPCB/REG/2021/119',
      'Class 1 (PCB, Gold/Copper extraction), Class 3 (Toners, Plastics)',
      '18/B Electronic City Phase I, Hosur Road, Bengaluru 560100',
      1,
    ],
    [
      'REC-003',
      'EcoRecycle Karnataka',
      'EcoRecycle State Authorized Facility',
      '+91-80-41558822 / compliance@ecorecycle.karnataka.gov.in',
      'KSPCB/EW/2023/092',
      'Class 2 (Lithium-ion cells), Class 5 (Industrial UPS batteries, Acid)',
      'Plot 104, Dobbaspet Industrial Area, Tumkur Road, Bengaluru Rural 562111',
      1,
    ],
    [
      'REC-004',
      'E-Parisaraa Bengaluru Facility',
      'E-Parisaraa Eco-Tech Recycling Pvt Ltd',
      '+91-80-28360190 / compliance@eparisaraa.in',
      'KSPCB/CPCB/EW/2020/017',
      'Class 1 (IT & Telecom ITEW1-ITEW15), Class 2 (Li-Ion), Precious Metal Recovery',
      'Plot 30-P3, Dobbaspet KIADB Industrial Area, Bengaluru 562111',
      1,
    ],
    [
      'REC-005',
      'Virogreen Karnataka E-Waste',
      'Virogreen India Circular Materials Ltd',
      '+91-80-40912255 / karnataka@virogreen.in',
      'CPCB/EPR/REC/2024/204',
      'Class 1 (Enterprise Servers), Class 3 (Imaging Toners), Class 4 (Monitors)',
      'Survey 78, Jigani Industrial Estate Phase II, Anekal, Bengaluru 560105',
      1,
    ],
  ];
  for (const r of recyclers) {
    await db.query(
      'INSERT INTO recyclers (recycler_id, name, organization, contact_info, license_number, authorized_waste_classes, address, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      r
    );
  }

  // 6. 60 Institutional Devices (Dec 2025 – Nov 2026)
  // Format: [id, serial, brand, model, purchaseDate, dept, type, status, condScore, estValue, hazardous, month, cpu, ram, storage, repairCost, battHealth, swollen, leak, loc, notes]
  const deviceSpecs = [
    // Canonical 9 devices (preserving IDs & statuses)
    ['DEV-2026-0001', 'DL-LAT-5420-9831', 'Dell', 'Latitude 5420', '2022-04-10', 'DEPT-CSE', 'TYPE-LAPTOP', 'UNDER_REPAIR', 6, 32000, 0, '2026-10', 'Intel Core i5-1145G7', '16 GB DDR4', '512 GB NVMe SSD', 4800, 78, false, false, 'CS Lab 4', 'Keyboard key travel sticking, thermal throttling under load'],
    ['DEV-2026-0002', 'HP-ED-800-4720', 'HP', 'EliteDesk 800 G5', '2021-08-15', 'DEPT-ECE', 'TYPE-DESKTOP', 'REPAIRED', 8, 24000, 0, '2026-10', 'Intel Core i7-9700', '16 GB DDR4', '512 GB NVMe SSD', 2200, 100, false, false, 'VLSI Design Lab', 'Power supply coil whine resolved via OEM PSU replacement'],
    ['DEV-2026-0003', 'PE-R740-00912', 'Dell', 'PowerEdge R740 Server', '2018-02-20', 'DEPT-CSE', 'TYPE-SERVER', 'READY_FOR_DISPOSAL', 2, 18000, 0, '2026-10', 'Dual Xeon Silver 4114', '128 GB ECC DDR4', '4x 1.2TB SAS RAID', 26000, null, false, false, 'Department Server Room', 'Backplane corrosion and RAID controller failure; beyond salvage'],
    ['DEV-2026-0004', 'APC-SMX-3000-84', 'APC Schneider', 'Smart-UPS 3000VA', '2019-06-11', 'DEPT-MECH', 'TYPE-POWER', 'SPECIAL_DISPOSAL', 1, 8000, 1, '2026-10', 'Microcontroller Logic', 'Embedded', '48V SLA String', 11000, 12, true, true, 'CAD/CAM Center', 'Battery acid leakage and severe lead-acid cell bulging detected'],
    ['DEV-2026-0005', 'SM-TAB-S7-5519', 'Samsung', 'Galaxy Tab S7', '2021-11-05', 'DEPT-CIVIL', 'TYPE-MOBILE', 'DONATED', 8, 22000, 0, '2026-10', 'Snapdragon 865+', '6 GB LPDDR5', '128 GB UFS 3.0', 0, 94, false, false, 'Survey Store', 'Surplus field inspection tablet in like-new condition'],
    ['DEV-2026-0006', 'SNY-TRN-1998-CRT', 'Sony', 'Trinitron CRT 17-inch', '2012-01-15', 'DEPT-BIOTECH', 'TYPE-DISPLAY', 'RECYCLED', 1, 1500, 1, '2026-10', 'Aperture Grille CRT', 'N/A', 'Leaded Funnel Glass', 4500, null, false, false, 'Bio-Imaging Facility', 'Obsolete cathode ray tube containing lead and barium'],
    ['DEV-2026-0007', 'LN-P520-7740', 'Lenovo', 'ThinkStation P520', '2023-01-18', 'DEPT-CSE', 'TYPE-DESKTOP', 'INSPECTED', 9, 65000, 0, '2026-10', 'Intel Xeon W-2235', '64 GB ECC DDR4', '1 TB NVMe Gen4', 0, 100, false, false, 'AI Research Lab', 'High-end workstation passes 100% MemTest; eligible for direct reuse'],
    ['DEV-2026-0008', 'HP-LJ-M608-2019', 'HP', 'LaserJet Enterprise M608', '2020-03-22', 'DEPT-ADMIN', 'TYPE-PRINTER', 'COLLECTED', 5, 14000, 0, '2026-10', 'ARM Cortex 1.2GHz', '512 MB', '16 GB eMMC', 0, null, false, false, 'Administration Wing', 'Paper feed sensor error E-42, roller slipping'],
    ['DEV-2026-0009', 'CS-CAT-2960X-48', 'Cisco', 'Catalyst 2960-X 48-Port', '2021-09-10', 'DEPT-ECE', 'TYPE-NETWORKING', 'REGISTERED', 7, 38000, 0, '2026-10', 'APM86392 Dual-Core', '512 MB', '128 MB Flash', 0, null, false, false, 'EC Core Closet', 'Decommissioned after campus Wi-Fi 6E PoE+ switch upgrade'],

    // Dec 2025 (4 devices)
    ['DEV-2026-0010', 'DL-OPT-7070-1101', 'Dell', 'OptiPlex 7070 Tower', '2020-01-15', 'DEPT-ISE', 'TYPE-DESKTOP', 'RECYCLED', 2, 11000, 0, '2025-12', 'Intel Core i5-9500', '8 GB DDR4', '256 GB SATA SSD', 8500, null, false, false, 'IS Programming Lab 1', 'Motherboard VRM burnout; repair exceeds 77% residual value'],
    ['DEV-2026-0011', 'LN-TP-T490-1102', 'Lenovo', 'ThinkPad T490', '2021-05-18', 'DEPT-CSE', 'TYPE-LAPTOP', 'DONATED', 8, 26000, 0, '2025-12', 'Intel Core i5-8265U', '16 GB DDR4', '512 GB NVMe', 0, 88, false, false, 'CSE Seminar Hall', 'Surplus faculty laptop wiped & imaged for rural school CSR'],
    ['DEV-2026-0012', 'HP-PB-450G7-1103', 'HP', 'ProBook 450 G7', '2021-07-22', 'DEPT-ADMIN', 'TYPE-LAPTOP', 'REPAIRED', 7, 29000, 0, '2025-12', 'Intel Core i5-10210U', '16 GB DDR4', '512 GB NVMe', 3800, 82, false, false, 'Accounts Office', 'DC power jack and hinge assembly restored'],
    ['DEV-2026-0013', 'LG-24MP59-1104', 'LG', 'UltraFine 24MP59G', '2019-11-10', 'DEPT-LIB', 'TYPE-DISPLAY', 'RECYCLED', 2, 3200, 0, '2025-12', 'IPS LED Panel', 'N/A', 'Controller Board', 4100, null, false, false, 'Digital Reading Room', 'Cracked LCD polarizer and faulty T-Con board'],

    // Jan 2026 (5 devices)
    ['DEV-2026-0014', 'DL-XPS-9300-1201', 'Dell', 'XPS 13 9300', '2021-03-14', 'DEPT-AIML', 'TYPE-LAPTOP', 'REPAIRED', 8, 48000, 0, '2026-01', 'Intel Core i7-1065G7', '16 GB LPDDR4x', '1 TB NVMe SSD', 5200, 85, false, false, 'AI Innovation Lab', 'Replaced USB-C Thunderbolt controller & thermal pad'],
    ['DEV-2026-0015', 'CS-ISR-4331-1202', 'Cisco', 'ISR 4331 Integrated Router', '2018-06-20', 'DEPT-ECE', 'TYPE-NETWORKING', 'RECYCLED', 2, 16000, 0, '2026-01', 'Quad-Core x86', '4 GB DRAM', '8 GB Flash', 14500, null, false, false, 'EC Telecom Rack', 'Flash corruption & dual PSU failure after surge'],
    ['DEV-2026-0016', 'AP-IPAD-PRO-1203', 'Apple', 'iPad Pro 11 (2nd Gen)', '2021-09-01', 'DEPT-BIOTECH', 'TYPE-MOBILE', 'DONATED', 8, 30000, 0, '2026-01', 'Apple A12Z Bionic', '6 GB RAM', '256 GB Flash', 0, 91, false, false, 'Bio-Instrumentation Lab', 'Clean reset; donated to science outreach center'],
    ['DEV-2026-0017', 'HP-Z4-G4-1204', 'HP', 'Z4 G4 Workstation', '2022-08-19', 'DEPT-MECH', 'TYPE-DESKTOP', 'INSPECTED', 9, 78000, 0, '2026-01', 'Intel Xeon W-2245', '64 GB ECC', '1 TB NVMe + Quadro', 0, null, false, false, 'FEA Simulation Lab', 'Peak performance verified; recommended for immediate REUSE'],
    ['DEV-2026-0018', 'EM-UPS-2KVA-1205', 'Emerson Liebert', 'GXT4 2000VA Online UPS', '2018-10-12', 'DEPT-EEE', 'TYPE-POWER', 'SPECIAL_DISPOSAL', 1, 6500, 1, '2026-01', 'DSP Inverter', 'Embedded', '72V SLA Bank', 9500, 8, true, true, 'Power Systems Lab', 'Swollen battery cells venting hydrogen sulfide; isolated'],

    // Feb 2026 (5 devices)
    ['DEV-2026-0019', 'LN-SR650-1301', 'Lenovo', 'ThinkSystem SR650', '2019-04-04', 'DEPT-CSE', 'TYPE-SERVER', 'REPAIRED', 7, 92000, 0, '2026-02', 'Dual Xeon Gold 5218', '256 GB ECC', '8x 1.92TB NVMe', 18000, null, false, false, 'CSE Cloud Cluster', 'Replaced redundant 1100W Platinum PSU and two SAS drives'],
    ['DEV-2026-0020', 'EP-ECOTANK-1302', 'Epson', 'EcoTank L15150', '2020-02-17', 'DEPT-CIVIL', 'TYPE-PRINTER', 'RECYCLED', 2, 9500, 0, '2026-02', 'PrecisionCore Controller', '256 MB', 'N/A', 7800, null, false, false, 'Civil Drafting Office', 'Printhead nozzles permanently clogged; waste ink pad saturated'],
    ['DEV-2026-0021', 'DL-P2419H-1303', 'Dell', 'UltraSharp P2419H 24"', '2021-12-08', 'DEPT-ISE', 'TYPE-DISPLAY', 'DONATED', 8, 11500, 0, '2026-02', '24" FHD IPS', 'N/A', 'DisplayPort 1.2', 0, null, false, false, 'IS Project Lab', 'Zero dead pixels; surplus after dual-4K monitor upgrade'],
    ['DEV-2026-0022', 'AR-2930F-1304', 'Aruba HPE', '2930F 24G PoE+ Switch', '2022-01-25', 'DEPT-AIML', 'TYPE-NETWORKING', 'INSPECTED', 6, 44000, 0, '2026-02', 'ARM Cortex-A9', '1 GB DDR3', '4 GB eMMC', 19500, null, false, false, 'AI Rack B2', 'Two PoE banks degraded; eligible for REFURBISH (44.3% ratio)'],
    ['DEV-2026-0023', 'AC-TM-P214-1305', 'Acer', 'TravelMate P214', '2020-09-14', 'DEPT-LIB', 'TYPE-LAPTOP', 'UNDER_REPAIR', 5, 19000, 0, '2026-02', 'Intel Core i5-10210U', '8 GB DDR4', '256 GB SSD', 4200, 68, false, false, 'Library E-Zone', 'NVMe boot drive failing SMART threshold; SSD swap active'],

    // Mar 2026 (5 devices)
    ['DEV-2026-0024', 'HP-EB-840G8-1401', 'HP', 'EliteBook 840 G8', '2022-02-11', 'DEPT-ISE', 'TYPE-LAPTOP', 'REPAIRED', 8, 42000, 0, '2026-03', 'Intel Core i7-1165G7', '16 GB DDR4', '512 GB NVMe', 4500, 86, false, false, 'ISE Faculty Wing', 'Display eDP ribbon cable replaced; zero flicker'],
    ['DEV-2026-0025', 'DL-OPT-5080-1402', 'Dell', 'OptiPlex 5080 Micro', '2021-06-19', 'DEPT-ADMIN', 'TYPE-DESKTOP', 'DONATED', 8, 25000, 0, '2026-03', 'Intel Core i5-10500T', '16 GB DDR4', '512 GB NVMe', 0, null, false, false, 'Examination Cell', 'Compact desktop wiped via NIST SP 800-88 for NGO lab'],
    ['DEV-2026-0026', 'CN-IR-2625-1403', 'Canon', 'imageRUNNER 2625i', '2017-08-12', 'DEPT-MECH', 'TYPE-PRINTER', 'RECYCLED', 2, 22000, 0, '2026-03', 'Dual Core 1GHz', '2 GB RAM', '64 GB eMMC', 19000, null, false, false, 'Mech Dept Office', 'Fuser unit and drum assembly worn out; 86% repair ratio'],
    ['DEV-2026-0027', 'SM-GAL-A8-1404', 'Samsung', 'Galaxy Tab A8', '2022-10-05', 'DEPT-CIVIL', 'TYPE-MOBILE', 'INSPECTED', 6, 13000, 0, '2026-03', 'Unisoc Tiger T618', '4 GB RAM', '64 GB eMMC', 6200, 74, false, false, 'Geotech Lab', 'Digitizer cracked; 47.7% repair ratio -> REFURBISH'],
    ['DEV-2026-0028', 'AP-UPS-5000-1405', 'APC Schneider', 'Symmetra LX 5kVA', '2019-01-22', 'DEPT-EEE', 'TYPE-POWER', 'READY_FOR_DISPOSAL', 2, 21000, 0, '2026-03', 'Redundant Intelligence', 'Embedded', 'SYBT5 Modules', 18500, 18, false, false, 'High Voltage Lab', 'Inverter IGBT short and exhausted battery modules'],

    // Apr 2026 (5 devices)
    ['DEV-2026-0029', 'LN-TC-M75Q-1501', 'Lenovo', 'ThinkCentre M75q Gen 2', '2023-03-10', 'DEPT-AIML', 'TYPE-DESKTOP', 'INSPECTED', 9, 46000, 0, '2026-04', 'AMD Ryzen 5 PRO 4650GE', '16 GB DDR4', '512 GB NVMe', 0, null, false, false, 'NLP Research Lab', 'Like-new workstation; recommended for direct REUSE'],
    ['DEV-2026-0030', 'DL-LAT-7410-1502', 'Dell', 'Latitude 7410', '2021-04-28', 'DEPT-CSE', 'TYPE-LAPTOP', 'UNDER_REPAIR', 5, 34000, 0, '2026-04', 'Intel Core i7-10610U', '16 GB DDR4', '512 GB NVMe', 5800, 64, false, false, 'Systems Lab 2', 'OEM battery replacement and trackpad swap in progress'],
    ['DEV-2026-0031', 'HP-DL380-G10-1503', 'HP', 'ProLiant DL380 Gen10', '2020-07-14', 'DEPT-ISE', 'TYPE-SERVER', 'REPAIRED', 8, 115000, 0, '2026-04', 'Dual Xeon Gold 6230', '192 GB DDR4', '6x 2.4TB SAS', 19500, null, false, false, 'ISE Data Center', 'Smart Array controller cache battery and fans replaced'],
    ['DEV-2026-0032', 'VS-VX2758-1504', 'ViewSonic', 'VX2758-2KP-MHD', '2020-11-19', 'DEPT-BIOTECH', 'TYPE-DISPLAY', 'RECYCLED', 2, 7500, 0, '2026-04', '27" QHD IPS', 'N/A', 'LED Backlight', 6800, null, false, false, 'Bioinformatics Lab', 'Backlight driver IC burnt; repair exceeds 90% residual value'],
    ['DEV-2026-0033', 'CS-SG350-28-1505', 'Cisco', 'SG350-28P Managed Switch', '2021-08-30', 'DEPT-LIB', 'TYPE-NETWORKING', 'DONATED', 8, 22000, 0, '2026-04', 'ARM Cortex-A9', '512 MB', '256 MB Flash', 0, null, false, false, 'Library Network Core', 'Factory reset; donated to govt polytechnic campus network'],

    // May 2026 (5 devices)
    ['DEV-2026-0034', 'AS-EXPERT-1601', 'ASUS', 'ExpertBook B9 B9400', '2022-05-11', 'DEPT-ECE', 'TYPE-LAPTOP', 'REPAIRED', 8, 52000, 0, '2026-05', 'Intel Core i7-1165G7', '16 GB LPDDR4x', '1 TB NVMe', 6200, 84, false, false, 'Signal Processing Lab', 'Speaker & hinge bracket replaced; tested 100% pass'],
    ['DEV-2026-0035', 'DL-R640-1602', 'Dell', 'PowerEdge R640', '2018-09-12', 'DEPT-AIML', 'TYPE-SERVER', 'RECYCLED', 2, 24000, 0, '2026-05', 'Dual Xeon Silver 4210', '64 GB ECC', '4x 960GB SSD', 22000, null, false, false, 'GPU Inference Rack', 'PCIe riser & planar board fault; routed to E-Parisaraa'],
    ['DEV-2026-0036', 'HP-M428FDW-1603', 'HP', 'LaserJet Pro MFP M428fdw', '2022-01-08', 'DEPT-ADMIN', 'TYPE-PRINTER', 'UNDER_REPAIR', 6, 21000, 0, '2026-05', '1200 MHz Controller', '512 MB', 'N/A', 3900, null, false, false, 'Registrar Office', 'ADF scanner motor jammed; replacement gear ordered'],
    ['DEV-2026-0037', 'LN-TB-M10-1604', 'Lenovo', 'Tab M10 FHD Plus', '2022-04-02', 'DEPT-CIVIL', 'TYPE-MOBILE', 'DONATED', 8, 12500, 0, '2026-05', 'MediaTek Helio P22T', '4 GB RAM', '128 GB eMMC', 0, 89, false, false, 'Transportation Lab', 'Used for traffic census; donated to rural science center'],
    ['DEV-2026-0038', 'LU-UPS-1500-1605', 'Luminous', 'Cruze 2kVA Sinewave UPS', '2019-07-19', 'DEPT-MECH', 'TYPE-POWER', 'SPECIAL_DISPOSAL', 1, 7000, 1, '2026-05', 'MOSFET Bridge', 'Embedded', '24V Tubular Lead-Acid', 8200, 10, true, true, 'Thermal Engg Lab', 'Electrolyte seepage & terminal sulfation; hazardous quarantine'],

    // Jun 2026 (5 devices)
    ['DEV-2026-0039', 'AP-MBP-14-1701', 'Apple', 'MacBook Pro 14 (M1 Pro)', '2022-11-10', 'DEPT-CSE', 'TYPE-LAPTOP', 'INSPECTED', 9, 98000, 0, '2026-06', 'Apple M1 Pro 10-Core', '16 GB Unified', '512 GB SSD', 0, 92, false, false, 'iOS & Mobile Lab', 'Zero faults; recommended for immediate REUSE reallocation'],
    ['DEV-2026-0040', 'HP-ED-800G6-1702', 'HP', 'EliteDesk 800 G6 SFF', '2021-10-15', 'DEPT-EEE', 'TYPE-DESKTOP', 'REPAIRED', 7, 31000, 0, '2026-06', 'Intel Core i7-10700', '16 GB DDR4', '512 GB NVMe', 3400, null, false, false, 'Control Systems Lab', 'NVMe thermal throttle fixed with heatsink & fresh SSD'],
    ['DEV-2026-0041', 'BN-GW2480-1703', 'BenQ', 'GW2480 24" Eye-Care', '2020-06-21', 'DEPT-LIB', 'TYPE-DISPLAY', 'DONATED', 7, 8500, 0, '2026-06', '24" FHD IPS', 'N/A', 'HDMI / DP', 0, null, false, false, 'Digital Library Bay 3', 'Crisp display; donated to community computer literacy center'],
    ['DEV-2026-0042', 'DL-N3048P-1704', 'Dell', 'Networking N3048P 48-Port', '2018-04-17', 'DEPT-ISE', 'TYPE-NETWORKING', 'READY_FOR_DISPOSAL', 2, 19000, 0, '2026-06', 'Broadcom StrataXGS', '1 GB RAM', '256 MB Flash', 16500, null, false, false, 'IS Network Closet', 'ASIC port bank 3 dead; 86.8% repair ratio'],
    ['DEV-2026-0043', 'BR-HL-L5100-1705', 'Brother', 'HL-L5100DN Monochrome', '2020-08-14', 'DEPT-BIOTECH', 'TYPE-PRINTER', 'COLLECTED', 5, 11000, 0, '2026-06', 'Cortex-A9 800MHz', '256 MB', 'N/A', 0, null, false, false, 'Biotech Office', 'Duplex tray jam & toner drum counter warning'],

    // Jul 2026 (5 devices)
    ['DEV-2026-0044', 'LN-TP-X1C9-1801', 'Lenovo', 'ThinkPad X1 Carbon Gen 9', '2022-03-09', 'DEPT-AIML', 'TYPE-LAPTOP', 'UNDER_REPAIR', 6, 62000, 0, '2026-07', 'Intel Core i7-1185G7', '16 GB LPDDR4x', '1 TB NVMe', 7500, 76, false, false, 'AI Research Wing', 'Type-C charging IC replacement underway in Central Cell'],
    ['DEV-2026-0045', 'DL-T3640-1802', 'Dell', 'Precision 3640 Tower', '2021-07-11', 'DEPT-MECH', 'TYPE-DESKTOP', 'REPAIRED', 8, 54000, 0, '2026-07', 'Intel Core i9-10900', '32 GB DDR4', '1 TB NVMe + RTX2060', 5500, null, false, false, 'SolidWorks CAD Lab', 'GPU fan bearing replaced; FurMark stable at 71C'],
    ['DEV-2026-0046', 'HP-Z24N-G2-1803', 'HP', 'Z24n G2 24" WUXGA', '2018-12-03', 'DEPT-ECE', 'TYPE-DISPLAY', 'RECYCLED', 2, 6000, 0, '2026-07', '24" 1920x1200 IPS', 'N/A', 'USB-C Hub', 5400, null, false, false, 'Embedded Systems Lab', 'Vertical line gate driver failure; panel unrepairable'],
    ['DEV-2026-0047', 'CS-CAT-3850-1804', 'Cisco', 'Catalyst 3850-24P', '2019-09-25', 'DEPT-CSE', 'TYPE-NETWORKING', 'READY_FOR_DISPOSAL', 3, 25000, 0, '2026-07', 'Quad-Core MIPS', '4 GB DRAM', '2 GB Flash', 19000, null, false, false, 'CSE Core Switch Room', 'StackWise backplane pin damage; 76% repair ratio'],
    ['DEV-2026-0048', 'AP-IPAD-AIR4-1805', 'Apple', 'iPad Air (4th Gen)', '2023-02-14', 'DEPT-ADMIN', 'TYPE-MOBILE', 'INSPECTED', 9, 34000, 0, '2026-07', 'Apple A14 Bionic', '4 GB RAM', '256 GB Flash', 0, 95, false, false, 'Dean Office', 'Pristine condition; recommended for immediate REUSE'],

    // Aug 2026 (5 devices)
    ['DEV-2026-0049', 'DL-LAT-5530-1901', 'Dell', 'Latitude 5530', '2022-09-18', 'DEPT-EEE', 'TYPE-LAPTOP', 'REPAIRED', 8, 46000, 0, '2026-08', 'Intel Core i5-1245U', '16 GB DDR4', '512 GB NVMe', 4100, 88, false, false, 'Smart Grid Lab', 'Replaced backlit keyboard and CMOS cell'],
    ['DEV-2026-0050', 'SM-TAB-S6L-1902', 'Samsung', 'Galaxy Tab S6 Lite', '2021-08-08', 'DEPT-BIOTECH', 'TYPE-MOBILE', 'DONATED', 7, 15000, 0, '2026-08', 'Exynos 9611', '4 GB RAM', '64 GB UFS', 0, 84, false, false, 'Field Microbiology', 'Clean reset & S-Pen included; donated to rural clinic'],
    ['DEV-2026-0051', 'HP-DL360-G9-1903', 'HP', 'ProLiant DL360 Gen9', '2017-05-16', 'DEPT-CSE', 'TYPE-SERVER', 'RECYCLED', 2, 17500, 0, '2026-08', 'Dual Xeon E5-2650v4', '64 GB DDR4', '4x 600GB SAS', 15500, null, false, false, 'Legacy Web Server Rack', 'Beyond 1.6x expected lifespan; rare earth metal recovery'],
    ['DEV-2026-0052', 'XP-M1136-1904', 'HP', 'LaserJet M1136 MFP', '2020-04-20', 'DEPT-CIVIL', 'TYPE-PRINTER', 'INSPECTED', 5, 9500, 0, '2026-08', '400 MHz ARM', '8 MB', 'N/A', 4800, null, false, false, 'Civil Lab 2', 'Scanner CIS lamp & pickup roller wear (50.5% ratio -> REFURBISH)'],
    ['DEV-2026-0053', 'LN-TC-M920-1905', 'Lenovo', 'ThinkCentre M920s', '2020-10-12', 'DEPT-ISE', 'TYPE-DESKTOP', 'COLLECTED', 6, 22000, 0, '2026-08', 'Intel Core i7-9700', '16 GB DDR4', '512 GB SSD', 0, null, false, false, 'IS Database Lab', 'Intermittent BSOD during heavy PostgreSQL queries'],

    // Sep 2026 (4 devices)
    ['DEV-2026-0054', 'AP-UPS-1500I-2001', 'APC Schneider', 'Smart-UPS 1500VA', '2021-01-30', 'DEPT-ECE', 'TYPE-POWER', 'READY_FOR_DISPOSAL', 3, 14000, 0, '2026-09', 'AVR Controller', 'Embedded', '24V 18Ah SLA', 10500, 22, false, false, 'RF & Microwave Lab', 'Relay chatter & battery bank end-of-life (75% repair ratio)'],
    ['DEV-2026-0055', 'DL-OPT-7090-2002', 'Dell', 'OptiPlex 7090 Tower', '2022-06-14', 'DEPT-CSE', 'TYPE-DESKTOP', 'UNDER_REPAIR', 6, 44000, 0, '2026-09', 'Intel Core i7-11700', '32 GB DDR4', '1 TB NVMe', 5900, null, false, false, 'Compiler Design Lab', 'Faulty 500W PSU replaced; undergoing 24h burn-in'],
    ['DEV-2026-0056', 'AS-ROG-G14-2003', 'ASUS', 'ROG Zephyrus G14', '2022-07-22', 'DEPT-AIML', 'TYPE-LAPTOP', 'COLLECTED', 7, 68000, 0, '2026-09', 'AMD Ryzen 9 6900HS', '16 GB DDR5', '1 TB NVMe + RX6700S', 0, 81, false, false, 'Computer Vision Lab', 'Liquid metal thermal check requested after semester'],
    ['DEV-2026-0057', 'LG-27UL500-2004', 'LG', '27UL500-W 4K UHD', '2021-11-11', 'DEPT-EEE', 'TYPE-DISPLAY', 'REGISTERED', 7, 19500, 0, '2026-09', '27" 4K UHD IPS', 'N/A', 'HDMI 2.0 / DP', 0, null, false, false, 'PCB CAD Lab', 'Logged for campus asset audit and reallocation'],

    // Nov 2026 (3 devices)
    ['DEV-2026-0058', 'LN-TP-P15-2101', 'Lenovo', 'ThinkPad P15 Gen 2', '2022-08-05', 'DEPT-MECH', 'TYPE-LAPTOP', 'READY_FOR_DISPOSAL', 2, 36000, 0, '2026-11', 'Intel Xeon W-11855M', '32 GB DDR4', '1 TB NVMe + RTX A3000', 29500, 45, false, false, 'CFD Workstation Lab', 'Spill corrosion across motherboard & GPU VRMs (81.9% ratio)'],
    ['DEV-2026-0059', 'UB-USW-PRO-2102', 'Ubiquiti', 'UniFi Switch Pro 48 PoE', '2023-04-12', 'DEPT-LIB', 'TYPE-NETWORKING', 'REGISTERED', 8, 49000, 0, '2026-11', 'ARM Cortex-A57', '1 GB RAM', 'SFP+ 10G Uplinks', 0, null, false, false, 'Knowledge Center Rack', 'Spare core switch staged for inspection'],
    ['DEV-2026-0060', 'DL-LAT-5430-2103', 'Dell', 'Latitude 5430', '2022-12-01', 'DEPT-ISE', 'TYPE-LAPTOP', 'REGISTERED', 7, 45000, 0, '2026-11', 'Intel Core i5-1235U', '16 GB DDR4', '512 GB NVMe', 0, 87, false, false, 'ISE Project Store', 'Newly intake-registered for semester asset rotation'],
  ];

  console.log(`[SeedRunner] Generating QR codes and inserting ${deviceSpecs.length} devices...`);
  const qrCodes = await Promise.all(
    deviceSpecs.map((d) => makeQr(d[0], d[1], d[2], d[3], d[5]))
  );

  for (let i = 0; i < deviceSpecs.length; i++) {
    const d = deviceSpecs[i];
    await db.query(
      `INSERT INTO devices (device_id, serial_number, brand, model, purchase_date, dept_id, type_id, current_status, condition_score, estimated_value, hazardous, qr_code, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [d[0], d[1], d[2], d[3], d[4], d[5], d[6], d[7], d[8], d[9], d[10], qrCodes[i], isoTs(d[11], 5 + (i % 20), 9 + (i % 8))]
    );
  }

  // 7. Collections, Inspections, Mongo Docs, Recommendations, Repairs, Transfers, Donations, Disposals, Certificates, Events
  let colIdx = 1;
  let inspIdx = 1;
  let recoIdx = 1;
  let repIdx = 1;
  let trfIdx = 1;
  let donIdx = 1;
  let dspIdx = 1;
  let evtIdx = 1;

  const techIds = ['TECH-001', 'TECH-002', 'TECH-003', 'TECH-004', 'TECH-005', 'TECH-006'];
  const techNames = ['Brajesh Pai', 'Amogh H', 'Priya Rao', 'Kiran Kumar', 'Meera Nair', 'Sneha Kulkarni'];
  const ngoRecipients = [
    ['Jnana Vikas Rural Educational Trust', 'Shri N. Murthy (+91-9448011234, info@jnanavikas.org)'],
    ['Vidya Bharati Government High School, Ramanagara', 'Principal Smt. Kavitha R (+91-9845122334, ghs.ramanagara@karnataka.gov.in)'],
    ['Akshaya Community Digital Literacy Center', 'Mr. Deepak Rao (+91-9900112233, digital@akshayaorg.in)'],
    ['Kasturba Polytechnic Computer Lab, Tumkur', 'Prof. Shivakumar (+91-9740119988, lab@kasturbapoly.edu.in)'],
    ['Sahyadri Rural Science Foundation', 'Dr. Anitha Hegde (+91-9449088776, outreach@sahyadriscience.org)'],
    ['Namma Bengaluru Youth Skill Mission', 'Ms. Rekha Sharma (+91-9880223344, skills@nbym.org)'],
    ['Sarvodaya Kannada Medium High School', 'Headmaster Sri Mahesh (+91-9480556677, sarvodaya.school@edu.in)'],
    ['Pragathi Women Vocational Training Institute', 'Mrs. Lakshmi Devi (+91-9611334455, admin@pragathivti.org)'],
  ];

  const recyclerIds = ['REC-001', 'REC-002', 'REC-003', 'REC-004', 'REC-005'];

  for (let i = 0; i < deviceSpecs.length; i++) {
    const [
      deviceId, serial, brand, model, purchaseDate, deptId, typeId,
      status, condScore, estValue, hazardous, monthStr,
      cpu, ram, storage, repairCost, battHealth, swollen, leak, loc, notes,
    ] = deviceSpecs[i];

    const tIdx = i % techIds.length;
    const techId = techIds[tIdx];
    const techName = techNames[tIdx];
    const dType = typeMap[typeId];

    // Event 1: Registration
    const regEvtId = `EVT-${String(evtIdx++).padStart(4, '0')}`;
    await db.query(
      `INSERT INTO lifecycle_events (event_id, device_id, event_type, from_status, to_status, performed_by, timestamp, details, metadata_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [regEvtId, deviceId, 'DEVICE_REGISTRATION', 'NONE', 'REGISTERED', 'Institutional Asset Clerk', isoTs(monthStr, 4, 9), `Registered ${brand} ${model} (S/N: ${serial}) under ${deptId}.`, sha256(`${regEvtId}|${deviceId}|REG`)]
    );

    if (status === 'REGISTERED') continue;

    // Collection
    const colId = `COL-${String(colIdx++).padStart(3, '0')}`;
    const initCond = condScore >= 8 ? 'EXCELLENT' : condScore >= 6 ? 'GOOD' : condScore >= 4 ? 'FAIR' : hazardous ? 'CRITICAL' : 'POOR';
    await db.query(
      `INSERT INTO collections (collection_id, device_id, collection_date, collected_by, location, initial_condition, remarks, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [colId, deviceId, isoDate(monthStr, 6), `${deptId.replace('DEPT-', '')} Coordinator`, loc, initCond, notes, isoTs(monthStr, 6, 11)]
    );

    const colEvtId = `EVT-${String(evtIdx++).padStart(4, '0')}`;
    await db.query(
      `INSERT INTO lifecycle_events (event_id, device_id, event_type, from_status, to_status, performed_by, timestamp, details, metadata_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [colEvtId, deviceId, 'COLLECTION_LOGGED', 'REGISTERED', 'COLLECTED', 'Asset Collection Officer', isoTs(monthStr, 6, 12), `Intake logged from ${loc}. Initial condition: ${initCond}.`, sha256(`${colEvtId}|${deviceId}|COL`)]
    );

    if (status === 'COLLECTED') continue;

    // Inspection + MongoDB Doc + Recommendation
    const inspId = `INSP-${String(inspIdx++).padStart(3, '0')}`;
    const ratio = estValue > 0 ? Number((repairCost / estValue).toFixed(4)) : 1.0;
    const overallCond = hazardous ? 'HAZARDOUS' : condScore >= 8 ? 'EXCELLENT' : condScore >= 6 ? 'GOOD' : condScore >= 4 ? 'FAIR' : 'POOR';
    const physCond = condScore >= 8 ? 'Clean chassis, zero structural damage' : condScore >= 5 ? 'Minor surface scuffs, intact frame' : hazardous ? 'Casing warped / chemical residue present' : 'Severe wear, corrosion or cracked enclosure';
    const funcCond = repairCost === 0 ? '100% pass on hardware stress tests' : condScore <= 2 ? 'Major board/component failure' : 'Partial fault requiring component service';

    await db.query(
      `INSERT INTO inspection_logs (inspection_id, device_id, technician_id, inspection_date, overall_condition, physical_condition, functional_condition, battery_health_pct, estimated_repair_cost, estimated_current_value, repair_cost_ratio, remarks, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [inspId, deviceId, techId, isoDate(monthStr, 8), overallCond, physCond, funcCond, battHealth, repairCost, estValue, ratio, notes, isoTs(monthStr, 8, 14)]
    );

    const mongoInspectionDoc = {
      deviceId,
      inspectionId: inspId,
      hardwareSpecs: {
        cpu,
        ram,
        storage,
        batterySpecs: battHealth !== null ? `Health ${battHealth}%` : 'AC Powered / Internal CMOS',
        screenCondition: typeId === 'TYPE-DISPLAY' ? physCond : 'Tested / Verified',
        portIntegrity: condScore >= 4 ? 'All I/O ports operational' : 'Oxidation / port damage noted',
      },
      componentChecklist: [
        { component: 'System Logic / Motherboard', status: condScore <= 2 ? 'DEFECTIVE' : 'OPERATIONAL', notes: condScore <= 2 ? 'Failure isolated on bench' : 'Voltage rails nominal' },
        { component: 'Power / Thermal Subsystem', status: hazardous ? 'DAMAGED' : repairCost > 0 ? 'DEGRADED' : 'OPERATIONAL', notes: notes },
        { component: 'Enclosure & Connectors', status: condScore >= 5 ? 'OPERATIONAL' : 'DEGRADED', notes: physCond },
      ],
      hazardousMaterials: {
        containsLithium: typeId === 'TYPE-LAPTOP' || typeId === 'TYPE-MOBILE',
        containsMercury: false,
        containsLead: Boolean(hazardous) || typeId === 'TYPE-DISPLAY' || typeId === 'TYPE-POWER',
        batterySwollen: Boolean(swollen),
        leakageDetected: Boolean(leak),
        radiationOrHeavyMetals: Boolean(hazardous),
      },
      diagnostics: {
        batteryWearPct: battHealth !== null ? Math.max(0, 100 - battHealth) : 0,
        thermalThrottling: deviceId === 'DEV-2026-0001',
        errorCodes: hazardous ? ['HAZARD_CONTAINMENT_ALERT', 'CELL_RUPTURE'] : repairCost > 0 ? ['DIAG_SERVICE_REQUIRED'] : ['ALL_TESTS_PASSED'],
        powerDrawWatts: typeId === 'TYPE-SERVER' ? 420 : typeId === 'TYPE-DESKTOP' ? 180 : 45,
      },
      technicianObservations: `${notes} Evaluated by ${techName}.`,
    };
    await db.saveInspectionDoc(mongoInspectionDoc);

    // Evaluate Recommendation using the actual rule engine
    const evalRes = recommendationEngine.evaluate({
      device: { purchase_date: purchaseDate, condition_score: condScore, estimated_value: estValue, hazardous: Boolean(hazardous) },
      deviceType: dType,
      inspection: { estimated_repair_cost: repairCost, estimated_current_value: estValue, battery_health_pct: battHealth },
      mongoInspection: mongoInspectionDoc,
      repairHistory: [],
    });

    const recoId = `REC-${String(recoIdx++).padStart(3, '0')}`;
    await db.query(
      `INSERT INTO recommendations (reco_id, device_id, inspection_id, recommendation_type, confidence_score, repair_cost_ratio, reasoning, generated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [recoId, deviceId, inspId, evalRes.recommendationType, evalRes.confidenceScore, Number(evalRes.repairCostRatio.toFixed(4)), evalRes.reasoning, isoTs(monthStr, 8, 15)]
    );

    const inspEvtId = `EVT-${String(evtIdx++).padStart(4, '0')}`;
    await db.query(
      `INSERT INTO lifecycle_events (event_id, device_id, event_type, from_status, to_status, performed_by, timestamp, details, metadata_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [inspEvtId, deviceId, 'INSPECTION_COMPLETED', 'COLLECTED', 'INSPECTED', `${techName} (${techId})`, isoTs(monthStr, 8, 15), `Technical inspection ${inspId} finished. Engine recommended: ${evalRes.recommendationType} (${evalRes.confidenceScore}% confidence).`, sha256(`${inspEvtId}|${deviceId}|INSP`)]
    );

    // Custody transfer for non-idle devices
    if (i % 2 === 0 || status === 'UNDER_REPAIR' || status === 'REPAIRED' || status === 'SPECIAL_DISPOSAL') {
      const trfId = `TRF-${String(trfIdx++).padStart(3, '0')}`;
      const dest =
        status === 'SPECIAL_DISPOSAL'
          ? 'Hazardous E-Waste Isolation Locker'
          : status === 'DONATED'
            ? 'Institutional CSR Handover Cell'
            : status === 'RECYCLED'
              ? 'Central E-Waste Dispatch Bay'
              : 'E-Waste Central Repair Cell (Lab 102)';
      await db.query(
        `INSERT INTO transfers (transfer_id, device_id, from_location, to_location, handled_by, transfer_date, reason, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [trfId, deviceId, loc, dest, techName, isoDate(monthStr, 9), `Chain-of-custody movement for ${status.toLowerCase().replace(/_/g, ' ')} workflow.`, isoTs(monthStr, 9, 10)]
      );
    }

    if (status === 'INSPECTED') continue;

    // Repairs
    if (status === 'UNDER_REPAIR' || status === 'REPAIRED') {
      const repId = `REP-${String(repIdx++).padStart(3, '0')}`;
      const repStatus = status === 'UNDER_REPAIR' ? 'IN_PROGRESS' : 'COMPLETED';
      const compDate = repStatus === 'COMPLETED' ? isoDate(monthStr, 14) : null;
      await db.query(
        `INSERT INTO repair_jobs (repair_id, device_id, technician_id, problem_description, parts_replaced, repair_cost, post_condition, status, start_date, completion_date, remarks, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          repId,
          deviceId,
          techId,
          notes,
          repStatus === 'COMPLETED' ? `OEM Replacement Assembly for ${brand} ${model}` : 'Replacement module staged on bench',
          repairCost || 2500,
          repStatus === 'COMPLETED' ? 'EXCELLENT' : 'OPERATIONAL',
          repStatus,
          isoDate(monthStr, 10),
          compDate,
          repStatus === 'COMPLETED' ? 'Passed 4-hour thermal & continuity QA benchmark.' : 'Undergoing active bench diagnostics.',
          isoTs(monthStr, 10, 11),
        ]
      );

      await db.saveRepairDoc({
        deviceId,
        repairId: repId,
        technicianId: techId,
        diagnosticSteps: [
          { stepNumber: 1, action: 'Initial diagnostic power & thermal sweep', observation: notes, passed: false },
          { stepNumber: 2, action: 'OEM component replacement & ESD reassembly', observation: 'Component seated & calibrated', passed: true },
        ],
        partsReplacedDetails: [
          { partName: `${brand} OEM Service Module`, partNumber: `FRU-${serial.slice(-6)}`, supplier: 'Authorized Campus Spares', unitCost: repairCost || 2500, warrantyPeriodMonths: 12 },
        ],
        qualityAssuranceChecklist: [
          { testItem: 'BIOS / Firmware Diagnostics', passed: true, testedBy: techName },
          { testItem: 'Thermal Load < 78C', passed: repStatus === 'COMPLETED', testedBy: techName },
        ],
        benchTestDurationMinutes: repStatus === 'COMPLETED' ? 180 : 60,
        postRepairThermalsCelsius: repStatus === 'COMPLETED' ? 66 : 74,
        notes: repStatus === 'COMPLETED' ? 'Restored to full institutional service.' : 'Repair in progress.',
      });

      const repStartEvt = `EVT-${String(evtIdx++).padStart(4, '0')}`;
      await db.query(
        `INSERT INTO lifecycle_events (event_id, device_id, event_type, from_status, to_status, performed_by, timestamp, details, metadata_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [repStartEvt, deviceId, 'REPAIR_INITIATED', 'INSPECTED', 'UNDER_REPAIR', techName, isoTs(monthStr, 10, 11), `Work order ${repId} issued to ${techName}.`, sha256(`${repStartEvt}|${deviceId}|REP1`)]
      );

      if (repStatus === 'COMPLETED') {
        const repDoneEvt = `EVT-${String(evtIdx++).padStart(4, '0')}`;
        await db.query(
          `INSERT INTO lifecycle_events (event_id, device_id, event_type, from_status, to_status, performed_by, timestamp, details, metadata_hash)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [repDoneEvt, deviceId, 'REPAIR_COMPLETED', 'UNDER_REPAIR', 'REPAIRED', techName, isoTs(monthStr, 14, 16), `Work order ${repId} completed. Device cleared for redeployment.`, sha256(`${repDoneEvt}|${deviceId}|REP2`)]
        );
      }
      continue;
    }

    // Donations
    if (status === 'DONATED') {
      const donId = `DON-${String(donIdx).padStart(3, '0')}`;
      const [ngoName, ngoContact] = ngoRecipients[(donIdx - 1) % ngoRecipients.length];
      donIdx++;
      await db.query(
        `INSERT INTO donations (donation_id, device_id, recipient_organization, contact_info, handover_by, donation_date, condition_at_donation, remarks, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [donId, deviceId, ngoName, ngoContact, 'Prof. B. K. Srinivas (CSR Outreach Chair)', isoDate(monthStr, 18), 'EXCELLENT', 'NIST-sanitized & loaded with open educational courseware.', isoTs(monthStr, 18, 13)]
      );

      const donEvt = `EVT-${String(evtIdx++).padStart(4, '0')}`;
      await db.query(
        `INSERT INTO lifecycle_events (event_id, device_id, event_type, from_status, to_status, performed_by, timestamp, details, metadata_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [donEvt, deviceId, 'DONATION_HANDOVER', 'INSPECTED', 'DONATED', 'CSR Committee', isoTs(monthStr, 18, 14), `Donated to ${ngoName} under institutional outreach.`, sha256(`${donEvt}|${deviceId}|DON`)]
      );
      continue;
    }

    // Ready for Disposal
    if (status === 'READY_FOR_DISPOSAL') {
      const rfdEvt = `EVT-${String(evtIdx++).padStart(4, '0')}`;
      await db.query(
        `INSERT INTO lifecycle_events (event_id, device_id, event_type, from_status, to_status, performed_by, timestamp, details, metadata_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [rfdEvt, deviceId, 'DISPOSAL_STAGED', 'INSPECTED', 'READY_FOR_DISPOSAL', techName, isoTs(monthStr, 16, 15), 'Unit staged in compliance bay awaiting authorized recycler handover.', sha256(`${rfdEvt}|${deviceId}|RFD`)]
      );
      continue;
    }

    // Recycled or Special Disposal -> Disposal + Polygon Anchor + Certificate
    if (status === 'RECYCLED' || status === 'SPECIAL_DISPOSAL') {
      const recyclerId = status === 'SPECIAL_DISPOSAL' ? 'REC-003' : recyclerIds[(dspIdx - 1) % recyclerIds.length];
      const recRow = recyclers.find((r) => r[0] === recyclerId);
      const dispDate = isoDate(monthStr, 22);
      const method =
        status === 'SPECIAL_DISPOSAL'
          ? 'Chemical Neutralization & Hazardous Battery Encapsulation'
          : deviceId === 'DEV-2026-0006'
            ? 'High-Temperature Leaded Glass Neutralization & Smelting'
            : 'CPCB Certified Dismantling & Precious Metal Hydrometallurgical Recovery';

      const certNumber = deviceId === 'DEV-2026-0006' ? 'CERT-2026-0006-POLY' : `CERT-${monthStr.replace('-', '')}-${deviceId.slice(-4)}-POLY`;
      const certPayload = {
        certificateNumber: certNumber,
        deviceId,
        serialNumber: serial,
        recyclerId,
        recyclerName: recRow[1],
        licenseNumber: recRow[4],
        disposalMethod: method,
        disposalDate: dispDate,
        authority: 'CPCB / KSPCB E-Waste Rules 2022 Schedule II',
      };
      const certHash = blockchainService.computeCertificateHash(certPayload);
      let anchor;
      const existing = await blockchainService.verifyDisposalCertificate(deviceId, certHash);
      if (existing && existing.blockNumber && existing.recordedHash) {
        const existingTx = await blockchainService.getDeviceAnchorTxHash(deviceId);
        anchor = {
          txHash: existingTx || certHash,
          blockNumber: existing.blockNumber,
          contractAddress: existing.contractAddress,
        };
      } else {
        anchor = await blockchainService.anchorDisposalCertificate({
          deviceId,
          certificateNumber: certNumber,
          certificateHash: certHash,
          recyclerId,
          disposalMethod: method,
        });
      }

      const dspId = `DSP-${String(dspIdx).padStart(3, '0')}`;
      const certId = `CERT-${String(dspIdx).padStart(3, '0')}`;
      dspIdx++;

      await db.query(
        `INSERT INTO disposals (disposal_id, device_id, recycler_id, method, disposal_date, certificate_hash, on_chain_tx_hash, remarks, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [dspId, deviceId, recyclerId, method, dispDate, certHash, anchor.txHash, 'Processed in full compliance with India E-Waste Management Rules 2022.', isoTs(monthStr, 22, 16)]
      );

      await db.query(
        `INSERT INTO disposal_certificates (certificate_id, disposal_id, certificate_number, certificate_hash, on_chain_tx_hash, block_number, contract_address, verification_status, issued_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [certId, dspId, certNumber, certHash, anchor.txHash, anchor.blockNumber, anchor.contractAddress, 'VERIFIED', isoTs(monthStr, 22, 16)]
      );

      const dspEvt = `EVT-${String(evtIdx++).padStart(4, '0')}`;
      await db.query(
        `INSERT INTO lifecycle_events (event_id, device_id, event_type, from_status, to_status, performed_by, timestamp, details, metadata_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [dspEvt, deviceId, 'DISPOSAL_CERTIFIED', 'READY_FOR_DISPOSAL', status, `Estate Officer / ${recRow[1]}`, isoTs(monthStr, 22, 17), `Certified ${status.toLowerCase()} completed. Certificate ${certNumber} anchored on Polygon Amoy.`, sha256(`${dspEvt}|${deviceId}|DSP`)]
      );

      await db.saveAuditDoc({
        eventId: dspEvt,
        deviceId,
        eventType: 'DISPOSAL_CERTIFIED',
        actor: { userId: 'USR-001', username: 'admin', role: 'ADMIN', ipAddress: '127.0.0.1' },
        action: `Status change: READY_FOR_DISPOSAL -> ${status}`,
        stateTransition: { fromStatus: 'READY_FOR_DISPOSAL', toStatus: status },
        payloadSnapshot: { certificateNumber: certNumber, txHash: anchor.txHash },
        cryptographicHash: certHash,
        blockchainSyncStatus: 'ANCHORED',
      });
    }
  }

  console.log(`[SeedRunner] Seeded ${departments.length} departments, ${deviceSpecs.length} devices, ${dspIdx - 1} blockchain certificates, ${evtIdx - 1} lifecycle events!`);
}

if (require.main === module) {
  runSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[SeedRunner] Fatal error:', err);
      process.exit(1);
    });
}

module.exports = runSeed;
