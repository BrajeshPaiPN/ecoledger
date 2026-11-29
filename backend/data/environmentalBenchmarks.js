/**
 * EcoLedger Environmental & Regulatory Benchmarks
 *
 * Grounded in published real-world datasets:
 *  1. UN Global E-waste Monitor 2024 (ITU & UNITAR) — global 62 Mt baseline,
 *     22.3% formal recycling rate, 82 Mt 2030 projection, and avoided CO2e per kg.
 *  2. India E-Waste (Management) Rules, 2022 (MoEFCC / CPCB) —
 *     Schedule I EEE item codes (ITEW / CEEW / LSEEW) and Schedule III
 *     Extended Producer Responsibility (EPR) recycling targets (60% FY24-25, 70% FY25-27, 80% FY27-28).
 */

const GLOBAL_AND_CPCB_BENCHMARKS = {
  source: 'UN Global E-waste Monitor 2024 (ITU/UNITAR) & India E-Waste (Management) Rules, 2022 (CPCB)',
  globalEwasteGeneratedMt: 62.0,
  globalProjected2030Mt: 82.0,
  globalFormalRecyclingRatePct: 22.3,
  indiaAnnualEwasteMt: 1.6,
  indiaEprTargetFY25Pct: 60.0,
  indiaEprTargetFY26Pct: 70.0,
  indiaEprTargetFY27Pct: 70.0,
  indiaEprTargetFY28Pct: 80.0,
  co2PerTreePerYearKg: 21.77,
};

/**
 * Per-unit hardware mass, embodied manufacturing CO2e (avoided via life extension:
 * REPAIRED / DONATED / INSPECTED-REUSE), primary-mining CO2e saved via formal recycling,
 * and typical urban-mining metal recovery yields per unit.
 */
const DEVICE_ENVIRONMENTAL_PROFILES = {
  'TYPE-LAPTOP': {
    cpcbCode: 'ITEW3',
    scheduleCategory: 'IT & Telecom Equipment (Portable Computing)',
    avgWeightKg: 2.1,
    embodiedCo2Kg: 280.0,
    recyclingCo2SavedKg: 12.5,
    metalsRecovered: { goldMg: 210, silverMg: 980, copperG: 145, aluminumG: 320, palladiumMg: 85 },
    estimatedRecoveryValueINR: 1850,
  },
  'TYPE-DESKTOP': {
    cpcbCode: 'ITEW2',
    scheduleCategory: 'IT & Telecom Equipment (Personal Computers)',
    avgWeightKg: 8.5,
    embodiedCo2Kg: 420.0,
    recyclingCo2SavedKg: 34.0,
    metalsRecovered: { goldMg: 340, silverMg: 1450, copperG: 520, aluminumG: 1150, palladiumMg: 130 },
    estimatedRecoveryValueINR: 3400,
  },
  'TYPE-SERVER': {
    cpcbCode: 'ITEW1',
    scheduleCategory: 'IT & Telecom Equipment (Mainframes & Enterprise Servers)',
    avgWeightKg: 19.5,
    embodiedCo2Kg: 1250.0,
    recyclingCo2SavedKg: 95.0,
    metalsRecovered: { goldMg: 950, silverMg: 4200, copperG: 1480, aluminumG: 2900, palladiumMg: 410 },
    estimatedRecoveryValueINR: 9800,
  },
  'TYPE-MOBILE': {
    cpcbCode: 'ITEW15',
    scheduleCategory: 'IT & Telecom Equipment (Cellular Phones & Tablets)',
    avgWeightKg: 0.45,
    embodiedCo2Kg: 75.0,
    recyclingCo2SavedKg: 4.2,
    metalsRecovered: { goldMg: 48, silverMg: 290, copperG: 26, aluminumG: 45, palladiumMg: 18 },
    estimatedRecoveryValueINR: 480,
  },
  'TYPE-PRINTER': {
    cpcbCode: 'ITEW6',
    scheduleCategory: 'IT & Telecom Equipment (Printers & Imaging)',
    avgWeightKg: 14.0,
    embodiedCo2Kg: 180.0,
    recyclingCo2SavedKg: 28.0,
    metalsRecovered: { goldMg: 85, silverMg: 340, copperG: 410, aluminumG: 760, palladiumMg: 22 },
    estimatedRecoveryValueINR: 1450,
  },
  'TYPE-NETWORKING': {
    cpcbCode: 'ITEW9',
    scheduleCategory: 'IT & Telecom Equipment (Switches, Routers & Terminals)',
    avgWeightKg: 4.2,
    embodiedCo2Kg: 140.0,
    recyclingCo2SavedKg: 19.5,
    metalsRecovered: { goldMg: 310, silverMg: 1120, copperG: 390, aluminumG: 620, palladiumMg: 110 },
    estimatedRecoveryValueINR: 2750,
  },
  'TYPE-DISPLAY': {
    cpcbCode: 'CEEW1',
    scheduleCategory: 'Consumer Electrical & Electronics (Monitors & CRT Displays)',
    avgWeightKg: 7.8,
    embodiedCo2Kg: 310.0,
    recyclingCo2SavedKg: 24.0,
    metalsRecovered: { goldMg: 140, silverMg: 620, copperG: 280, aluminumG: 540, palladiumMg: 40 },
    estimatedRecoveryValueINR: 1350,
  },
  'TYPE-POWER': {
    cpcbCode: 'LSEEW-UPS',
    scheduleCategory: 'Power Conditioning & Lead-Acid Backup Systems',
    avgWeightKg: 28.0,
    embodiedCo2Kg: 260.0,
    recyclingCo2SavedKg: 52.0,
    metalsRecovered: { goldMg: 65, silverMg: 280, copperG: 1250, aluminumG: 1400, palladiumMg: 15 },
    estimatedRecoveryValueINR: 3950,
  },
};

module.exports = {
  GLOBAL_AND_CPCB_BENCHMARKS,
  DEVICE_ENVIRONMENTAL_PROFILES,
};
