const bcrypt = require('bcryptjs');
const db = require('./dbAdapter');
const blockchainService = require('../services/blockchainService');

async function runSeed() {
  console.log('[SeedRunner] Initializing database adapter...');
  await db.init();

  console.log('[SeedRunner] Generating bcrypt hashes...');
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const techPasswordHash = await bcrypt.hash('tech123', 10);
  const viewerPasswordHash = await bcrypt.hash('viewer123', 10);

  console.log('[SeedRunner] Seeding Departments...');
  const departments = [
    ['DEPT-CSE', 'Computer Science & Engineering', 'CS Block, 3rd Floor', 'Dr. B. K. Srinivas', 'hod.cse@rvce.edu.in'],
    ['DEPT-ECE', 'Electronics & Communication', 'EC Block, 2nd Floor', 'Dr. K. V. Suresh', 'hod.ece@rvce.edu.in'],
    ['DEPT-MECH', 'Mechanical Engineering', 'Mech Block, Ground Floor', 'Dr. M. Krishna', 'hod.mech@rvce.edu.in'],
    ['DEPT-CIVIL', 'Civil Engineering', 'Civil Block, 1st Floor', 'Dr. Radhakrishna', 'hod.civil@rvce.edu.in'],
    ['DEPT-BIOTECH', 'Biotechnology', 'Biotech Block, 4th Floor', 'Dr. Vidya Niranjan', 'hod.biotech@rvce.edu.in'],
    ['DEPT-ADMIN', 'Central Administration & Estate Office', 'Administrative Block, Ground Floor', 'Mr. S. Ramesh', 'estate.office@rvce.edu.in'],
  ];
  for (const d of departments) {
    await db.query(
      'INSERT INTO departments (dept_id, dept_name, building, contact_person, contact_email) VALUES (?, ?, ?, ?, ?)',
      d
    );
  }

  console.log('[SeedRunner] Seeding Device Types...');
  const deviceTypes = [
    ['TYPE-LAPTOP', 'Laptop / Notebook', 4.5, 'CLASS-2-BATTERY', 'Portable computing devices with lithium-ion batteries and LED displays'],
    ['TYPE-DESKTOP', 'Desktop PC Workstation', 6.0, 'CLASS-1-PCB', 'Tower desktops, motherboards, PSUs, and internal cooling systems'],
    ['TYPE-SERVER', 'Rackmount Server', 5.0, 'CLASS-1-ENTERPRISE', 'High-density multi-CPU enterprise rack servers, RAID arrays, redundant PSUs'],
    ['TYPE-MOBILE', 'Smartphone & Tablet', 3.0, 'CLASS-2-BATTERY', 'Handheld mobile devices, touchscreens, integrated lithium-polymer batteries'],
    ['TYPE-PRINTER', 'Laser & Inkjet Printer', 5.0, 'CLASS-3-TONER', 'Office imaging devices, heavy toner residues, mechanical roller assemblies'],
    ['TYPE-NETWORKING', 'Network Switch & Router', 7.0, 'CLASS-1-PCB', 'Managed enterprise Layer 2/3 switches, routers, and PoE equipment'],
    ['TYPE-DISPLAY', 'Monitor & CRT Display', 6.0, 'CLASS-4-HEAVY-METALS', 'LCD/LED monitors and legacy CRT monitors with leaded glass funnel'],
    ['TYPE-POWER', 'UPS & Power Equipment', 4.0, 'CLASS-5-HAZARDOUS', 'Uninterruptible power supplies, heavy sealed lead-acid (SLA) batteries'],
  ];
  for (const t of deviceTypes) {
    await db.query(
      'INSERT INTO device_types (type_id, category, typical_lifespan_years, hazard_class, description) VALUES (?, ?, ?, ?, ?)',
      t
    );
  }

  console.log('[SeedRunner] Seeding Users...');
  const users = [
    ['USR-001', 'admin', 'admin@ecoledger.rvce.edu.in', adminPasswordHash, 'ADMIN', 'Institutional System Administrator', 1],
    ['USR-002', 'brajesh', 'brajesh.tech@ecoledger.rvce.edu.in', techPasswordHash, 'TECHNICIAN', 'Brajesh Pai (Hardware Specialist)', 1],
    ['USR-003', 'amogh_tech', 'amogh.tech@ecoledger.rvce.edu.in', techPasswordHash, 'TECHNICIAN', 'Amogh H (Systems Technician)', 1],
    ['USR-004', 'priya_tech', 'priya.tech@ecoledger.rvce.edu.in', techPasswordHash, 'TECHNICIAN', 'Priya Rao (Network & Diagnostics)', 1],
    ['USR-005', 'hod_cse', 'hod.cse@rvce.edu.in', viewerPasswordHash, 'VIEWER', 'Dr. Srinivas (Head of CSE)', 1],
    ['USR-006', 'kspcb_auditor', 'auditor@kspcb.gov.in', viewerPasswordHash, 'VIEWER', 'KSPCB Environmental Auditor', 1],
  ];
  for (const u of users) {
    await db.query(
      'INSERT INTO users (user_id, username, email, password_hash, role, full_name, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
      u
    );
  }

  console.log('[SeedRunner] Seeding Technicians...');
  const technicians = [
    ['TECH-001', 'USR-002', 'DEPT-CSE', 'Brajesh Pai', 'Component Level Soldering & PCB Diagnostics', '+91-9845012341'],
    ['TECH-002', 'USR-003', 'DEPT-CSE', 'Amogh H', 'Server Hardware & Battery Safety Protocol', '+91-9845012342'],
    ['TECH-003', 'USR-004', 'DEPT-ECE', 'Priya Rao', 'Display Panels, Firmware & Power Electronics', '+91-9845012343'],
  ];
  for (const tech of technicians) {
    await db.query(
      'INSERT INTO technicians (technician_id, user_id, dept_id, name, specialization, contact_info) VALUES (?, ?, ?, ?, ?, ?)',
      tech
    );
  }

  console.log('[SeedRunner] Seeding Authorized Recyclers...');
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
  ];
  for (const r of recyclers) {
    await db.query(
      'INSERT INTO recyclers (recycler_id, name, organization, contact_info, license_number, authorized_waste_classes, address, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      r
    );
  }

  console.log('[SeedRunner] Seeding Devices...');
  const devices = [
    // 1. UNDER REPAIR
    ['DEV-2026-0001', 'DL-LAT-5420-9831', 'Dell', 'Latitude 5420', '2022-04-10', 'DEPT-CSE', 'TYPE-LAPTOP', 'UNDER_REPAIR', 6, 32000.00, 0, 'data:image/svg+xml;utf8,<svg>QR_DEV-2026-0001</svg>'],
    // 2. REPAIRED
    ['DEV-2026-0002', 'HP-ED-800-4720', 'HP', 'EliteDesk 800 G5', '2020-08-15', 'DEPT-ECE', 'TYPE-DESKTOP', 'REPAIRED', 8, 24000.00, 0, 'data:image/svg+xml;utf8,<svg>QR_DEV-2026-0002</svg>'],
    // 3. READY FOR DISPOSAL (Recommended RECYCLE)
    ['DEV-2026-0003', 'PE-R740-00912', 'Dell', 'PowerEdge R740 Server', '2018-02-20', 'DEPT-CSE', 'TYPE-SERVER', 'READY_FOR_DISPOSAL', 2, 18000.00, 0, 'data:image/svg+xml;utf8,<svg>QR_DEV-2026-0003</svg>'],
    // 4. SPECIAL DISPOSAL (Battery swelling hazard)
    ['DEV-2026-0004', 'APC-SMX-3000-84', 'APC Schneider', 'Smart-UPS 3000VA', '2019-06-11', 'DEPT-MECH', 'TYPE-POWER', 'SPECIAL_DISPOSAL', 1, 8000.00, 1, 'data:image/svg+xml;utf8,<svg>QR_DEV-2026-0004</svg>'],
    // 5. DONATED
    ['DEV-2026-0005', 'SM-TAB-S7-5519', 'Samsung', 'Galaxy Tab S7', '2021-11-05', 'DEPT-CIVIL', 'TYPE-MOBILE', 'DONATED', 8, 22000.00, 0, 'data:image/svg+xml;utf8,<svg>QR_DEV-2026-0005</svg>'],
    // 6. RECYCLED (Certified on Polygon testnet!)
    ['DEV-2026-0006', 'SNY-TRN-1998-CRT', 'Sony', 'Trinitron CRT 17-inch', '2012-01-15', 'DEPT-BIOTECH', 'TYPE-DISPLAY', 'RECYCLED', 1, 1500.00, 1, 'data:image/svg+xml;utf8,<svg>QR_DEV-2026-0006</svg>'],
    // 7. INSPECTED (Recommended REUSE)
    ['DEV-2026-0007', 'LN-P520-7740', 'Lenovo', 'ThinkStation P520', '2023-01-18', 'DEPT-CSE', 'TYPE-DESKTOP', 'INSPECTED', 9, 65000.00, 0, 'data:image/svg+xml;utf8,<svg>QR_DEV-2026-0007</svg>'],
    // 8. COLLECTED
    ['DEV-2026-0008', 'HP-LJ-M608-2019', 'HP', 'LaserJet Enterprise M608', '2020-03-22', 'DEPT-ADMIN', 'TYPE-PRINTER', 'COLLECTED', 5, 14000.00, 0, 'data:image/svg+xml;utf8,<svg>QR_DEV-2026-0008</svg>'],
    // 9. REGISTERED
    ['DEV-2026-0009', 'CS-CAT-2960X-48', 'Cisco', 'Catalyst 2960-X 48-Port', '2021-09-10', 'DEPT-ECE', 'TYPE-NETWORKING', 'REGISTERED', 7, 38000.00, 0, 'data:image/svg+xml;utf8,<svg>QR_DEV-2026-0009</svg>'],
  ];

  for (const dev of devices) {
    await db.query(
      'INSERT INTO devices (device_id, serial_number, brand, model, purchase_date, dept_id, type_id, current_status, condition_score, estimated_value, hazardous, qr_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      dev
    );
  }

  console.log('[SeedRunner] Seeding Collections...');
  const collections = [
    ['COL-001', 'DEV-2026-0001', '2026-10-01', 'Prof. Ramesh (CSE)', 'CS Lab 4', 'FAIR', 'Keyboard key travel sticking, overheating during graphics workloads'],
    ['COL-002', 'DEV-2026-0002', '2026-10-05', 'Dr. Suresh (ECE)', 'VLSI Design Lab', 'GOOD', 'Replaced with newer M2 workstations; fully operational unit'],
    ['COL-003', 'DEV-2026-0003', '2026-10-10', 'Amogh H (SysAdmin)', 'Department Server Room', 'POOR', 'Fan failure on Bay 2, multiple SAS drive SMART errors'],
    ['COL-004', 'DEV-2026-0004', '2026-10-12', 'Estate Officer (MECH)', 'CAD/CAM Center', 'CRITICAL', 'Audible hum, battery bay chassis bulging outward (hazardous)'],
    ['COL-005', 'DEV-2026-0005', '2026-10-15', 'Civil Survey Lab', 'Survey Store', 'EXCELLENT', 'Surplus field inspection tablet after GPS survey project completion'],
    ['COL-006', 'DEV-2026-0006', '2026-10-18', 'Dr. Vidya (Biotech)', 'Bio-Imaging Facility', 'OBSOLETE', 'Obsolete cathode ray tube; replaced by digital microscope monitors'],
    ['COL-007', 'DEV-2026-0007', '2026-10-20', 'Amogh H (SysAdmin)', 'AI Research Lab', 'EXCELLENT', 'Workstation reallocation requested for M.Tech lab'],
    ['COL-008', 'DEV-2026-0008', '2026-10-22', 'Central Store Keeper', 'Administration Wing', 'FAIR', 'Paper feed sensor error code E-42, roller slipping'],
  ];
  for (const c of collections) {
    await db.query(
      'INSERT INTO collections (collection_id, device_id, collection_date, collected_by, location, initial_condition, remarks) VALUES (?, ?, ?, ?, ?, ?, ?)',
      c
    );
  }

  console.log('[SeedRunner] Seeding Inspection Logs & MongoDB Documents...');
  const inspections = [
    // [inspection_id, device_id, tech_id, date, overall, phys, func, batt_health, repair_cost, est_value, ratio, remarks]
    ['INSP-001', 'DEV-2026-0001', 'TECH-001', '2026-10-02', 'FAIR', 'Minor chassis scuffs', 'Overheating, thermal throttle', 78, 4800.00, 32000.00, 0.1500, 'Requires thermal repasting and replacement of dual cooling fan assembly.'],
    ['INSP-002', 'DEV-2026-0002', 'TECH-003', '2026-10-06', 'GOOD', 'Clean condition', 'Power supply coil whine', 100, 2200.00, 24000.00, 0.0917, 'Minor PSU fan capacitor replaced. Machine bench tested 100% stable.'],
    ['INSP-003', 'DEV-2026-0003', 'TECH-002', '2026-10-11', 'POOR', 'Corrosion on rear backplane', 'Motherboard chipset failure', 0, 26000.00, 18000.00, 1.4444, 'Repair cost exceeds total current residual value. System reached end-of-life.'],
    ['INSP-004', 'DEV-2026-0004', 'TECH-002', '2026-10-13', 'CRITICAL', 'Casing warped by battery expansion', 'Internal short circuit hazard', 12, 11000.00, 8000.00, 1.3750, 'HAZARD: Battery acid leakage and severe lead-acid cell bulging detected. Immediate isolation required.'],
    ['INSP-005', 'DEV-2026-0005', 'TECH-001', '2026-10-16', 'EXCELLENT', 'Pristine, no scratches', 'Fully operational, reset to factory', 94, 0.00, 22000.00, 0.0000, 'Device in like-new condition. Suitable for donation to educational NGO.'],
    ['INSP-006', 'DEV-2026-0006', 'TECH-003', '2026-10-19', 'HAZARDOUS', 'Leaded glass intact, casing yellowed', 'Non-functional flyback transformer', 0, 4500.00, 1500.00, 3.0000, 'CRT monitor contains lead and barium. Mandated for certified hazardous e-waste dismantling.'],
    ['INSP-007', 'DEV-2026-0007', 'TECH-001', '2026-10-21', 'EXCELLENT', 'Pristine workstation', '100% pass on MemTest & PassMark', 100, 0.00, 65000.00, 0.0000, 'High-end workstation ready for immediate redeployment in advanced research lab.'],
  ];
  for (const i of inspections) {
    await db.query(
      'INSERT INTO inspection_logs (inspection_id, device_id, technician_id, inspection_date, overall_condition, physical_condition, functional_condition, battery_health_pct, estimated_repair_cost, estimated_current_value, repair_cost_ratio, remarks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      i
    );
  }

  // Seed MongoDB Inspection Documents
  await db.saveInspectionDoc({
    deviceId: 'DEV-2026-0001',
    inspectionId: 'INSP-001',
    hardwareSpecs: {
      cpu: 'Intel Core i5-1145G7 @ 2.60GHz',
      ram: '16 GB DDR4-3200',
      storage: '512 GB NVMe SSD (Health: 98%)',
      batterySpecs: '4-cell 63Wh ExpressCharge',
      screenCondition: 'FHD IPS Non-touch, Zero dead pixels',
      portIntegrity: 'USB-C Thunderbolt 4 port functional',
    },
    componentChecklist: [
      { component: 'Motherboard', status: 'OPERATIONAL', notes: 'Voltage rails stable' },
      { component: 'Cooling Fan', status: 'DEGRADED', notes: 'Bearing rattle at 4000+ RPM' },
      { component: 'Keyboard', status: 'OPERATIONAL', notes: 'All keys registering' },
      { component: 'Battery', status: 'OPERATIONAL', notes: 'Health at 78%, cycle count 340' },
    ],
    hazardousMaterials: {
      containsLithium: true,
      containsMercury: false,
      containsLead: false,
      batterySwollen: false,
      leakageDetected: false,
      radiationOrHeavyMetals: false,
    },
    diagnostics: {
      batteryWearPct: 22,
      thermalThrottling: true,
      errorCodes: ['THERMAL_EVENT_CPU_98C'],
      powerDrawWatts: 45,
    },
    technicianObservations: 'Recommended thermal repasting with Noctua NT-H2 and heatsink cleanout. Unit has 3+ years operational life remaining.',
  });

  await db.saveInspectionDoc({
    deviceId: 'DEV-2026-0004',
    inspectionId: 'INSP-004',
    hardwareSpecs: {
      cpu: 'Microcontroller Logic Board',
      ram: 'Embedded',
      storage: 'Flash EEPROM',
      batterySpecs: '48V Sealed Lead Acid (SLA) String',
      screenCondition: 'LCD Status Display Cracked',
      portIntegrity: 'Terminal blocks showing sulfur oxidation',
    },
    componentChecklist: [
      { component: 'Transformer', status: 'DEGRADED', notes: 'High winding resistance' },
      { component: 'Battery Bank', status: 'DAMAGED', notes: 'Physical rupture and acid venting' },
      { component: 'Inverter Board', status: 'DEFECTIVE', notes: 'MOSFET array blown' },
    ],
    hazardousMaterials: {
      containsLithium: false,
      containsMercury: false,
      containsLead: true,
      batterySwollen: true,
      leakageDetected: true,
      radiationOrHeavyMetals: true,
    },
    diagnostics: {
      batteryWearPct: 100,
      thermalThrottling: false,
      errorCodes: ['BATTERY_DISCONNECT_FAULT', 'ACID_LEAK_SENSOR_TRIGGER'],
      powerDrawWatts: 0,
    },
    technicianObservations: 'DANGER: Device has breached containment. Handled under hazardous materials protocol. DO NOT ATTEMPT REPAIR.',
  });

  console.log('[SeedRunner] Seeding Recommendations...');
  const recommendations = [
    ['REC-001', 'DEV-2026-0001', 'INSP-001', 'REPAIR', 94.50, 0.1500, 'Device is within standard lifespan (age 4.5 yr vs typical 4.5 yr). Repair cost is 15.0% of estimated value, well under the 40.0% threshold. Repair is economically justified.'],
    ['REC-002', 'DEV-2026-0002', 'INSP-002', 'REPAIR', 98.00, 0.0917, 'Minor power supply replacement cost is under 10% of device value. Component overhaul yields fully functional workstation.'],
    ['REC-003', 'DEV-2026-0003', 'INSP-003', 'RECYCLE', 96.00, 1.4444, 'Repair cost (Rs. 26,000) exceeds current device value (Rs. 18,000) with ratio 1.44. Server has exceeded 6-year typical lifespan. Recommended for component recycling.'],
    ['REC-004', 'DEV-2026-0004', 'INSP-004', 'SPECIAL DISPOSAL', 100.00, 1.3750, 'SAFETY OVERRIDE: Swollen battery and acid leakage detected. Immediate transfer to authorized Class 5 hazardous waste handler mandated under E-Waste Rules 2022.'],
    ['REC-005', 'DEV-2026-0005', 'INSP-005', 'DONATE', 92.00, 0.0000, 'Device in excellent condition with 94% battery health. No institutional repair needed. Ideal candidate for educational community donation.'],
    ['REC-006', 'DEV-2026-0006', 'INSP-006', 'RECYCLE', 99.00, 3.0000, 'Obsolete cathode ray tube technology containing leaded funnel glass. Certified material recovery via CleanEwaste Ltd required.'],
    ['REC-007', 'DEV-2026-0007', 'INSP-007', 'REUSE', 97.50, 0.0000, 'Workstation passes 100% hardware diagnostics with high performance specs. Direct reallocation to AI Lab approved.'],
  ];
  for (const reco of recommendations) {
    await db.query(
      'INSERT INTO recommendations (reco_id, device_id, inspection_id, recommendation_type, confidence_score, repair_cost_ratio, reasoning) VALUES (?, ?, ?, ?, ?, ?, ?)',
      reco
    );
  }

  console.log('[SeedRunner] Seeding Repair Jobs & MongoDB Repair Docs...');
  const repairJobs = [
    ['REP-001', 'DEV-2026-0001', 'TECH-001', 'Thermal paste replacement, fan assembly renewal, and keyboard cleaning', 'Dell Latitude 5420 OEM Fan & Heatsink (DP/N 09H8N3)', 4800.00, 'OPERATIONAL', 'IN_PROGRESS', '2026-10-03', null, 'New cooling module installed. Currently undergoing 48-hour thermal load cycle.'],
    ['REP-002', 'DEV-2026-0002', 'TECH-003', 'Power supply unit replacement and CMOS battery renewal', 'HP 250W 80-Plus Gold PSU (Part # L08261-004)', 2200.00, 'EXCELLENT', 'COMPLETED', '2026-10-07', '2026-10-08', 'Passed all stress tests. Ready for redeployment in ECE faculty room.'],
  ];
  for (const rep of repairJobs) {
    await db.query(
      'INSERT INTO repair_jobs (repair_id, device_id, technician_id, problem_description, parts_replaced, repair_cost, post_condition, status, start_date, completion_date, remarks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      rep
    );
  }

  await db.saveRepairDoc({
    deviceId: 'DEV-2026-0001',
    repairId: 'REP-001',
    technicianId: 'TECH-001',
    diagnosticSteps: [
      { stepNumber: 1, action: 'Bench thermal scan under FurMark stress', observation: 'CPU peaked at 99C within 4 minutes', passed: false },
      { stepNumber: 2, action: 'Disassembly and heat pipe examination', observation: 'Dry Arctic Silver residue, dust clogging exhaust fins', passed: true },
      { stepNumber: 3, action: 'Replacement of OEM fan module', observation: 'RPM speed sensor responsive at 2200-5400 RPM', passed: true },
    ],
    partsReplacedDetails: [
      { partName: 'Dell 5420 Fan & Copper Heatsink', partNumber: '09H8N3', supplier: 'Dell India Spares', unitCost: 4500, warrantyPeriodMonths: 12 },
      { partName: 'Thermal Interface Material (Noctua NT-H2)', partNumber: 'NT-H2-3.5g', supplier: 'Authorized Distributor', unitCost: 300, warrantyPeriodMonths: 0 },
    ],
    qualityAssuranceChecklist: [
      { testItem: 'BIOS Hardware Diagnostics', passed: true, testedBy: 'Brajesh Pai' },
      { testItem: 'Thermal limit under 80C under 100% load', passed: true, testedBy: 'Brajesh Pai' },
      { testItem: 'Chassis ground continuity test', passed: true, testedBy: 'Brajesh Pai' },
    ],
    benchTestDurationMinutes: 120,
    postRepairThermalsCelsius: 68,
    notes: 'Unit performance fully restored to factory specifications.',
  });

  console.log('[SeedRunner] Seeding Transfers...');
  const transfers = [
    ['TRF-001', 'DEV-2026-0001', 'CS Lab 4', 'E-Waste Central Repair Cell (Lab 102)', 'Amogh H', '2026-10-02', 'Moved for technician thermal overhaul and repair.'],
    ['TRF-002', 'DEV-2026-0002', 'VLSI Design Lab', 'ECE Faculty Room 204', 'Dr. Suresh', '2026-10-09', 'Reallocated after successful repair and refurbishment.'],
    ['TRF-003', 'DEV-2026-0004', 'CAD/CAM Center', 'Hazardous E-Waste Isolation Locker', 'Estate Officer', '2026-10-14', 'Isolated in fireproof containment cabinet pending hazardous disposal.'],
    ['TRF-004', 'DEV-2026-0005', 'Survey Store', 'Institutional CSR Handover Cell', 'Civil Dept Clerk', '2026-10-17', 'Staged for community donation handover.'],
  ];
  for (const trf of transfers) {
    await db.query(
      'INSERT INTO transfers (transfer_id, device_id, from_location, to_location, handled_by, transfer_date, reason) VALUES (?, ?, ?, ?, ?, ?, ?)',
      trf
    );
  }

  console.log('[SeedRunner] Seeding Donations...');
  await db.query(
    'INSERT INTO donations (donation_id, device_id, recipient_organization, contact_info, handover_by, donation_date, condition_at_donation, remarks) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      'DON-001',
      'DEV-2026-0005',
      'Jnana Vikas Rural Educational Trust',
      'Shri N. Murthy (+91-9448011234, info@jnanavikas.org)',
      'Prof. B. K. Srinivas (Institutional Committee Chair)',
      '2026-10-25',
      'EXCELLENT',
      'Provided with pre-installed digital textbook materials and charging adapter for rural digital literacy program.',
    ]
  );

  console.log('[SeedRunner] Seeding Disposals & Anchoring Polygon Blockchain Certificate...');
  const certNumber = 'CERT-2026-0006-POLY';
  const certData = {
    certificateNumber: certNumber,
    deviceId: 'DEV-2026-0006',
    serialNumber: 'SNY-TRN-1998-CRT',
    recyclerId: 'REC-001',
    recyclerName: 'CleanEwaste Management Ltd',
    licenseNumber: 'KSPCB/REG/EW/2022/048',
    disposalMethod: 'CERTIFIED_LEADED_GLASS_RECOVERY',
    disposalDate: '2026-10-28',
    authority: 'CPCB / KSPCB E-Waste Rules 2022 Schedule II',
  };
  const certHash = blockchainService.computeCertificateHash(certData);

  // Submit to blockchain service
  const blockchainAnchor = await blockchainService.anchorDisposalCertificate({
    deviceId: 'DEV-2026-0006',
    certificateNumber: certNumber,
    certificateHash: certHash,
    recyclerId: 'REC-001',
    disposalMethod: 'CERTIFIED_LEADED_GLASS_RECOVERY',
  });

  await db.query(
    'INSERT INTO disposals (disposal_id, device_id, recycler_id, method, disposal_date, certificate_hash, on_chain_tx_hash, remarks) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      'DSP-001',
      'DEV-2026-0006',
      'REC-001',
      'High-Temperature Leaded Glass Neutralization & Smelting',
      '2026-10-28',
      certHash,
      blockchainAnchor.txHash,
      'Recycled in full compliance with E-Waste Management Rules 2022. Chain of custody verified on Polygon.',
    ]
  );

  await db.query(
    'INSERT INTO disposal_certificates (certificate_id, disposal_id, certificate_number, certificate_hash, on_chain_tx_hash, block_number, contract_address, verification_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      'CERT-001',
      'DSP-001',
      certNumber,
      certHash,
      blockchainAnchor.txHash,
      blockchainAnchor.blockNumber,
      blockchainAnchor.contractAddress,
      'VERIFIED',
    ]
  );

  console.log('[SeedRunner] Seeding Lifecycle Events (Audit Trail)...');
  const events = [
    ['EVT-001', 'DEV-2026-0001', 'DEVICE_REGISTRATION', 'NONE', 'REGISTERED', 'Prof. Ramesh (CSE)', 'Device registered into institutional registry with unique QR code.'],
    ['EVT-002', 'DEV-2026-0001', 'COLLECTION_LOGGED', 'REGISTERED', 'COLLECTED', 'Prof. Ramesh (CSE)', 'Intake logged from CS Lab 4.'],
    ['EVT-003', 'DEV-2026-0001', 'INSPECTION_COMPLETED', 'COLLECTED', 'INSPECTED', 'Brajesh Pai (TECH-001)', 'Diagnostic assessment completed. Ratio 0.1500.'],
    ['EVT-004', 'DEV-2026-0001', 'REPAIR_INITIATED', 'INSPECTED', 'UNDER_REPAIR', 'Brajesh Pai (TECH-001)', 'Work order REP-001 issued for thermal fan assembly replacement.'],
    ['EVT-005', 'DEV-2026-0006', 'DISPOSAL_CERTIFIED', 'READY_FOR_DISPOSAL', 'RECYCLED', 'Estate Officer / CleanEwaste Ltd', 'Physical handover completed. Certificate anchored on Polygon Amoy testnet.'],
  ];
  for (const evt of events) {
    await db.query(
      'INSERT INTO lifecycle_events (event_id, device_id, event_type, from_status, to_status, performed_by, details) VALUES (?, ?, ?, ?, ?, ?, ?)',
      evt
    );
  }

  console.log('[SeedRunner] Data seed completed successfully!');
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
