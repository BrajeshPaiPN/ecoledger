const assert = require('assert');
const http = require('http');

const BASE_URL = 'http://localhost:5000/api';

async function makeRequest(endpoint, method = 'GET', data = null, token = null, binary = false) {
  const url = new URL(BASE_URL + endpoint);
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
  };
  if (token) {
    options.headers['Authorization'] = `Bearer ${token}`;
  }

  return new Promise((resolve, reject) => {
    const req = http.request(url, options, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const buffer = Buffer.concat(chunks);
        if (binary) {
          return resolve({ status: res.statusCode, buffer, headers: res.headers });
        }
        const body = buffer.toString('utf8');
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed, headers: res.headers });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body, headers: res.headers });
        }
      });
    });
    req.on('error', reject);
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function runTestSuite() {
  console.log('------------------------------------------------------------');
  console.log('   EcoLedger 15-Point Automated Integration Test Suite      ');
  console.log('------------------------------------------------------------');

  let adminToken = null;
  let viewerToken = null;
  let testDeviceId = null;
  let disposedDeviceId = null;
  let testCertNumber = null;
  let testCertHash = null;

  try {
    // 1. Health Check & Real Blockchain Status
    console.log('[Test 1] Health Endpoint & Real EVM Multi-Store Telemetry...');
    const health = await makeRequest('/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.status, 'ONLINE');
    assert(health.data.mysqlMode);
    assert(health.data.mongoMode);
    assert(
      health.data.blockchainMode === 'LOCAL_POLYGON_EVM' || health.data.blockchainMode === 'LIVE_POLYGON_AMOY',
      `Expected live EVM blockchainMode, got: ${health.data.blockchainMode}`
    );
    assert.strictEqual(health.data.blockchainConnected, true);

    const chainStatus = await makeRequest('/blockchain/status');
    assert.strictEqual(chainStatus.status, 200);
    assert.strictEqual(chainStatus.data.connected, true);
    assert(chainStatus.data.contractAddress && chainStatus.data.contractAddress.startsWith('0x'));
    console.log(`  PASS: Online | Mode=${health.data.blockchainMode} | Contract=${chainStatus.data.contractAddress} | Block=${chainStatus.data.currentBlockNumber}`);

    // 2. Admin Login (Username & Institutional Email) + Profile
    console.log('[Test 2] Authentication - Admin Login & Email Login...');
    const loginRes = await makeRequest('/auth/login', 'POST', {
      username: 'admin',
      password: 'admin123',
    });
    assert.strictEqual(loginRes.status, 200);
    assert.strictEqual(loginRes.data.success, true);
    assert.strictEqual(loginRes.data.user.role, 'ADMIN');
    adminToken = loginRes.data.token;

    const emailLogin = await makeRequest('/auth/login', 'POST', {
      username: 'admin@ecoledger.rvce.edu.in',
      password: 'admin123',
    });
    assert.strictEqual(emailLogin.status, 200);
    assert.strictEqual(emailLogin.data.user.username, 'admin');

    const meRes = await makeRequest('/auth/me', 'GET', null, adminToken);
    assert.strictEqual(meRes.status, 200);
    assert.strictEqual(meRes.data.user.username, 'admin');
    console.log('  PASS: Admin authenticated via username & institutional email.');

    // 3. RBAC Enforcement (VIEWER cannot register devices or anchor disposals)
    console.log('[Test 3] RBAC Security - Viewer Read-Only Enforcement...');
    const viewerLogin = await makeRequest('/auth/login', 'POST', {
      username: 'hod_cse',
      password: 'viewer123',
    });
    assert.strictEqual(viewerLogin.status, 200);
    viewerToken = viewerLogin.data.token;

    const forbiddenDevice = await makeRequest('/devices', 'POST', {
      serial_number: 'RBAC-BLOCK',
      brand: 'Dell',
      model: 'Test',
      dept_id: 'DEPT-CSE',
      type_id: 'TYPE-LAPTOP',
    }, viewerToken);
    assert.strictEqual(forbiddenDevice.status, 403);

    const forbiddenDisposal = await makeRequest('/disposals', 'POST', {
      device_id: 'DEV-2026-0003',
      recycler_id: 'REC-001',
      method: 'Test',
    }, viewerToken);
    assert.strictEqual(forbiddenDisposal.status, 403);
    console.log('  PASS: VIEWER blocked with HTTP 403 on write/admin endpoints.');

    // 4. Master Data & Correlated Subquery Counts
    console.log('[Test 4] Master Data - Departments & Device Types...');
    const depts = await makeRequest('/departments', 'GET', null, adminToken);
    const types = await makeRequest('/devices/types', 'GET', null, adminToken);
    assert.strictEqual(depts.status, 200);
    assert(depts.data.departments.length >= 10, 'Expected >= 10 seeded departments');
    const cseDept = depts.data.departments.find((d) => d.dept_id === 'DEPT-CSE');
    assert(cseDept && cseDept.device_count > 0, 'Expected correlated subquery device_count > 0 for DEPT-CSE');
    assert.strictEqual(types.data.deviceTypes.length, 8);
    console.log(`  PASS: ${depts.data.departments.length} departments (CSE count=${cseDept.device_count}), ${types.data.deviceTypes.length} types.`);

    // 5. Joined Device Listing & Multi-Column OR Search
    console.log('[Test 5] Device Registry - JOIN Resolution & OR Search...');
    const searchRes = await makeRequest('/devices?search=Dell', 'GET', null, adminToken);
    assert.strictEqual(searchRes.status, 200);
    assert(searchRes.data.devices.length >= 1);
    assert(searchRes.data.devices[0].dept_name, 'Expected joined dept_name');
    assert(searchRes.data.devices[0].category, 'Expected joined category');
    console.log(`  PASS: Search 'Dell' returned ${searchRes.data.devices.length} joined records.`);

    // 6. Register New Device + Real PNG QR Code
    console.log('[Test 6] Device Module - Register New Equipment & QR Code...');
    const regRes = await makeRequest('/devices', 'POST', {
      serial_number: 'TEST-DEV-SN-' + Date.now().toString().slice(-5),
      brand: 'Lenovo',
      model: 'ThinkPad T14 Gen 4',
      purchase_date: '2023-06-15',
      dept_id: 'DEPT-CSE',
      type_id: 'TYPE-LAPTOP',
      condition_score: 6,
      estimated_value: 38000.00,
      hazardous: false,
      initial_condition: 'FAIR',
      location: 'CSE Embedded Lab',
      remarks: 'Automated test suite device registration',
    }, adminToken);
    assert.strictEqual(regRes.status, 201);
    assert(regRes.data.deviceId.startsWith('DEV-'));
    assert(regRes.data.qrCode.startsWith('data:image/png;base64,'));
    testDeviceId = regRes.data.deviceId;
    console.log(`  PASS: Device registered: ${testDeviceId} with PNG QR code.`);

    // 7. Inspection + MongoDB Document + Rule-Based Recommendation Engine
    console.log('[Test 7] Inspection, MongoDB Doc & Recommendation Engine...');
    const inspRes = await makeRequest('/inspections', 'POST', {
      device_id: testDeviceId,
      technician_id: 'TECH-001',
      overall_condition: 'FAIR',
      physical_condition: 'Minor scratches, hinge slightly loose',
      functional_condition: 'Keyboard spacebar sticking, battery wear 25%',
      battery_health_pct: 75,
      estimated_repair_cost: 3200.00,
      estimated_current_value: 38000.00,
      remarks: 'Requires keyboard module replacement',
      hardware_specs: {
        cpu: 'AMD Ryzen 5 PRO 6650U',
        ram: '16GB LPDDR5',
        storage: '512GB SSD',
      },
      component_checklist: [
        { component: 'Motherboard', status: 'OPERATIONAL', notes: 'OK' },
        { component: 'Keyboard', status: 'DEGRADED', notes: 'Spacebar sticking' },
      ],
      hazardous_materials: {
        containsLithium: true,
        batterySwollen: false,
      },
    }, adminToken);
    assert.strictEqual(inspRes.status, 201);
    assert.strictEqual(inspRes.data.recommendation.recommendationType, 'REPAIR');
    console.log(`  PASS: Recommendation Engine returned ${inspRes.data.recommendation.recommendationType}.`);

    // 8. Repair Workflow
    console.log('[Test 8] Repair Management - Issue Work Order & Complete...');
    const repRes = await makeRequest('/repairs', 'POST', {
      device_id: testDeviceId,
      technician_id: 'TECH-001',
      problem_description: 'Keyboard spacebar replacement and contact cleaning',
      repair_cost: 3200.00,
    }, adminToken);
    assert.strictEqual(repRes.status, 201);
    const repId = repRes.data.repairId;

    const repUpdate = await makeRequest(`/repairs/${repId}/status`, 'PUT', {
      status: 'COMPLETED',
      parts_replaced: 'Lenovo OEM Backlit Keyboard Module (FRU 5M11D31102)',
      post_condition: 'EXCELLENT',
      remarks: 'All 84 keys verified working. Bench test passed 100%.',
    }, adminToken);
    assert.strictEqual(repUpdate.status, 200);
    console.log(`  PASS: Repair job ${repId} completed.`);

    // 9. Certified Disposal & Polygon Anchoring (pick an available READY_FOR_DISPOSAL device)
    console.log('[Test 9] Disposal & Polygon Blockchain Anchoring...');
    const readyList = await makeRequest('/devices?status=READY_FOR_DISPOSAL', 'GET', null, adminToken);
    assert.strictEqual(readyList.status, 200);
    assert(readyList.data.devices.length >= 1, 'Expected at least 1 READY_FOR_DISPOSAL device');
    disposedDeviceId = readyList.data.devices[0].device_id;

    const dspRes = await makeRequest('/disposals', 'POST', {
      device_id: disposedDeviceId,
      recycler_id: 'REC-001',
      method: 'E-Waste Smelting & Rare Earth Metal Recovery',
      disposal_date: '2026-11-29',
      remarks: 'End-of-life certified recycling test',
      target_status: 'RECYCLED',
    }, adminToken);
    assert.strictEqual(dspRes.status, 201);
    assert(dspRes.data.certificateHash.startsWith('0x'));
    assert(dspRes.data.blockchainReceipt.txHash.startsWith('0x'));
    testCertNumber = dspRes.data.certificateNumber;
    testCertHash = dspRes.data.certificateHash;
    console.log(`  PASS: ${disposedDeviceId} disposed -> ${testCertNumber} anchored on Polygon.`);

    // 10. Blockchain Certificate Verification (Valid & Tampered)
    console.log('[Test 10] Blockchain Verification (Valid vs Tampered Hash)...');
    const verifyValid = await makeRequest('/certificates/verify', 'POST', {
      deviceId: disposedDeviceId,
      certificateHash: testCertHash,
    });
    assert.strictEqual(verifyValid.status, 200);
    assert.strictEqual(verifyValid.data.verification.isValid, true);

    const verifyTampered = await makeRequest('/certificates/verify', 'POST', {
      deviceId: disposedDeviceId,
      certificateHash: '0x' + '9'.repeat(64),
    });
    assert.strictEqual(verifyTampered.status, 200);
    assert.strictEqual(verifyTampered.data.verification.isValid, false);
    console.log('  PASS: Valid certificate verified and tampered hash flagged as INVALID.');

    // 11. Official PDF Certificate Download
    console.log('[Test 11] Official PDF Certificate Stream...');
    const pdfRes = await makeRequest(`/certificates/${encodeURIComponent(testCertNumber)}/pdf`, 'GET', null, null, true);
    assert.strictEqual(pdfRes.status, 200);
    assert(String(pdfRes.headers['content-type']).includes('application/pdf'));
    assert.strictEqual(pdfRes.buffer.subarray(0, 5).toString('ascii'), '%PDF-');
    console.log(`  PASS: Generated valid PDF certificate (${pdfRes.buffer.length} bytes).`);

    // 12. Reports, ESG Metrics & Filtered Lifecycle Report
    console.log('[Test 12] Reports, ESG Benchmarks & Filtered Lifecycle Report...');
    const summary = await makeRequest('/reports/summary', 'GET', null, adminToken);
    assert.strictEqual(summary.status, 200);
    assert(summary.data.summary.totalDevices >= 60);
    assert(summary.data.esgMetrics.co2AvoidedKg > 0);
    assert(Array.isArray(summary.data.monthlyTrends) && summary.data.monthlyTrends.length === 12);
    assert(Array.isArray(summary.data.departmentScorecard) && summary.data.departmentScorecard.length >= 10);
    assert.strictEqual(summary.data.globalBenchmarks.globalFormalRecyclingRatePct, 22.3);

    const esg = await makeRequest('/reports/esg', 'GET', null, adminToken);
    assert.strictEqual(esg.status, 200);
    assert(esg.data.categoryCompliance.length === 8);

    const lifecycle = await makeRequest('/reports/lifecycle', 'GET', null, adminToken);
    assert.strictEqual(lifecycle.status, 200);
    assert(lifecycle.data.data.length >= 60);
    assert(lifecycle.data.data[0].dept_name);
    console.log(`  PASS: ${summary.data.summary.totalDevices} devices, ${summary.data.esgMetrics.co2AvoidedKg} kg CO2e avoided, 12-month trends & CPCB categories verified.`);

    // 13. DBMS Overview Endpoint
    console.log('[Test 13] DBMS Architecture Overview (15 BCNF Tables)...');
    const dbmsOverview = await makeRequest('/dbms/overview', 'GET', null, adminToken);
    assert.strictEqual(dbmsOverview.status, 200);
    assert.strictEqual(dbmsOverview.data.tables.length, 15);
    assert.strictEqual(dbmsOverview.data.presetQueries.length, 7);
    const devicesMeta = dbmsOverview.data.tables.find((t) => t.name === 'devices');
    assert(devicesMeta && devicesMeta.rowCount >= 60);
    console.log(`  PASS: 15 BCNF tables verified (devices rows=${devicesMeta.rowCount}), 7 preset SQL queries loaded.`);

    // 14. DBMS Read-Only SQL Explorer (Multi-table JOIN + Mutation Guard)
    console.log('[Test 14] DBMS Read-Only SQL Workbench & Mutation Guard...');
    const joinRes = await makeRequest('/dbms/query', 'POST', {
      sql: 'SELECT dp.dept_name, COUNT(d.device_id) AS device_count, SUM(d.estimated_value) AS total_value FROM departments dp LEFT JOIN devices d ON dp.dept_id = d.dept_id GROUP BY dp.dept_id, dp.dept_name ORDER BY device_count DESC',
    }, adminToken);
    assert.strictEqual(joinRes.status, 200);
    assert(joinRes.data.rows.length >= 10);
    assert(joinRes.data.columns.includes('dept_name'));

    const blockedRes = await makeRequest('/dbms/query', 'POST', {
      sql: 'DROP TABLE devices',
    }, adminToken);
    assert.strictEqual(blockedRes.status, 400);
    console.log(`  PASS: GROUP BY JOIN returned ${joinRes.data.rows.length} rows in ${joinRes.data.executionTimeMs}ms; DROP TABLE blocked with HTTP 400.`);

    // 15. Real On-Chain Certificate Revocation
    console.log('[Test 15] Real On-Chain Smart Contract Revocation...');
    const revokeRes = await makeRequest(`/certificates/${disposedDeviceId}/revoke`, 'POST', {
      reason: 'Automated test suite audit revocation check',
    }, adminToken);
    assert.strictEqual(revokeRes.status, 200);
    assert(revokeRes.data.receipt.txHash.startsWith('0x'));

    const verifyAfterRevoke = await makeRequest('/certificates/verify', 'POST', {
      deviceId: disposedDeviceId,
      certificateHash: testCertHash,
    });
    assert.strictEqual(verifyAfterRevoke.status, 200);
    assert.strictEqual(verifyAfterRevoke.data.verification.isValid, false);
    assert.strictEqual(verifyAfterRevoke.data.verification.isRevoked, true);
    assert.strictEqual(verifyAfterRevoke.data.verification.status, 'REVOKED_ON_CHAIN');
    console.log(`  PASS: On-chain revocation confirmed in block #${revokeRes.data.receipt.blockNumber}; verification now returns REVOKED_ON_CHAIN.`);

    // 16. Public Unauthenticated QR Verification Portal Lookup
    console.log('[Test 16] Public Unauthenticated QR Certificate & Asset Lookup...');
    const publicCertRes = await makeRequest('/certificates/public/DEV-2026-0006');
    assert.strictEqual(publicCertRes.status, 200);
    assert.strictEqual(publicCertRes.data.certificate.device_id, 'DEV-2026-0006');
    assert.strictEqual(publicCertRes.data.verification.isValid, true);
    assert(publicCertRes.data.certificate.pdfUrl.includes('/api/certificates/'));

    const publicActiveRes = await makeRequest('/certificates/public/DEV-2026-0059');
    assert.strictEqual(publicActiveRes.status, 404);
    assert.strictEqual(publicActiveRes.data.assetPreview.device_id, 'DEV-2026-0059');
    console.log('  PASS: Unauthenticated public QR lookup verified for disposed cert & non-disposed asset preview.');

    console.log('------------------------------------------------------------');
    console.log('   ALL 16 AUTOMATED INTEGRATION TESTS PASSED (100% SUCCESS) ');
    console.log('------------------------------------------------------------');
  } catch (err) {
    console.error('TEST SUITE FAILED:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  runTestSuite();
}

module.exports = runTestSuite;
