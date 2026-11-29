const assert = require('assert');
const http = require('http');

const BASE_URL = 'http://localhost:5000/api';

async function makeRequest(endpoint, method = 'GET', data = null, token = null) {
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
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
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
  console.log('   EcoLedger Automated Backend Integration Test Suite       ');
  console.log('------------------------------------------------------------');

  let adminToken = null;
  let testDeviceId = null;
  let testCertNumber = null;
  let testCertHash = null;

  try {
    // 1. Health Check
    console.log('[Test 1] Health Endpoint...');
    const health = await makeRequest('/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.status, 'ONLINE');
    console.log('  PASS: Backend server is healthy. Modes: MySQL =', health.data.mysqlMode, ', Mongo =', health.data.mongoMode);

    // 2. Admin Login
    console.log('[Test 2] Authentication - Admin Login...');
    const loginRes = await makeRequest('/auth/login', 'POST', {
      username: 'admin',
      password: 'admin123',
    });
    assert.strictEqual(loginRes.status, 200);
    assert.strictEqual(loginRes.data.success, true);
    assert.strictEqual(loginRes.data.user.role, 'ADMIN');
    adminToken = loginRes.data.token;
    console.log('  PASS: Admin authenticated. JWT received.');

    // 3. User Profile
    console.log('[Test 3] Authentication - Fetch Current User...');
    const meRes = await makeRequest('/auth/me', 'GET', null, adminToken);
    assert.strictEqual(meRes.status, 200);
    assert.strictEqual(meRes.data.user.username, 'admin');
    console.log('  PASS: Profile validated for', meRes.data.user.full_name);

    // 4. List Departments & Types
    console.log('[Test 4] Master Data - Departments & Device Types...');
    const depts = await makeRequest('/departments', 'GET', null, adminToken);
    const types = await makeRequest('/devices/types', 'GET', null, adminToken);
    assert(depts.data.departments.length >= 6);
    assert(types.data.deviceTypes.length >= 8);
    console.log(`  PASS: Retrieved ${depts.data.departments.length} departments and ${types.data.deviceTypes.length} device types.`);

    // 5. Register New Device
    console.log('[Test 5] Device Module - Register New Equipment...');
    const regRes = await makeRequest('/devices', 'POST', {
      serial_number: 'TEST-DEV-SN-' + Date.now().toString().slice(-4),
      brand: 'Lenovo',
      model: 'ThinkPad T14 Gen 3',
      purchase_date: '2022-06-15',
      dept_id: 'DEPT-CSE',
      type_id: 'TYPE-LAPTOP',
      condition_score: 6,
      estimated_value: 35000.00,
      hazardous: false,
      initial_condition: 'FAIR',
      location: 'CSE Embedded Lab',
      remarks: 'Automated test suite device registration',
    }, adminToken);
    assert.strictEqual(regRes.status, 201);
    assert(regRes.data.deviceId.startsWith('DEV-'));
    assert(regRes.data.qrCode.startsWith('data:image/'));
    testDeviceId = regRes.data.deviceId;
    console.log(`  PASS: Device registered: ${testDeviceId} with generated QR code.`);

    // 6. Device Inspection & Recommendation
    console.log('[Test 6] Inspection & Rule-Based Recommendation Engine...');
    const inspRes = await makeRequest('/inspections', 'POST', {
      device_id: testDeviceId,
      technician_id: 'TECH-001',
      overall_condition: 'FAIR',
      physical_condition: 'Minor scratches, hinge slightly loose',
      functional_condition: 'Keyboard spacebar sticking, battery wear 25%',
      battery_health_pct: 75,
      estimated_repair_cost: 3200.00,
      estimated_current_value: 35000.00,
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
    console.log(`  PASS: Inspection recorded. Engine recommended: ${inspRes.data.recommendation.recommendationType} (Ratio: ${(inspRes.data.recommendation.repairCostRatio * 100).toFixed(1)}%).`);

    // 7. Repair Workflow
    console.log('[Test 7] Repair Management - Issue Work Order & Complete...');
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
    console.log(`  PASS: Repair job ${repId} completed. Device status transitioned to REPAIRED.`);

    // 8. Certified Disposal & Polygon Blockchain Anchoring
    console.log('[Test 8] Disposal & Polygon Blockchain Anchoring...');
    const dspRes = await makeRequest('/disposals', 'POST', {
      device_id: 'DEV-2026-0003', // Legacy server marked ready for disposal
      recycler_id: 'REC-001',
      method: 'E-Waste Smelting & Rare Earth Metal Recovery',
      disposal_date: '2026-11-29',
      remarks: 'End-of-life enterprise server certified recycling',
      target_status: 'RECYCLED',
    }, adminToken);
    assert.strictEqual(dspRes.status, 201);
    assert(dspRes.data.certificateHash.startsWith('0x'));
    assert(dspRes.data.blockchainReceipt.txHash.startsWith('0x'));
    testCertNumber = dspRes.data.certificateNumber;
    testCertHash = dspRes.data.certificateHash;
    console.log(`  PASS: Certificate ${testCertNumber} anchored on Polygon (${dspRes.data.blockchainReceipt.network}). Tx: ${dspRes.data.blockchainReceipt.txHash}`);

    // 9. Blockchain Certificate Verification
    console.log('[Test 9] Blockchain Verification (Valid and Tampered Tests)...');
    // 9a: Valid verification
    const verifyValid = await makeRequest('/certificates/verify', 'POST', {
      deviceId: 'DEV-2026-0003',
      certificateHash: testCertHash,
    });
    assert.strictEqual(verifyValid.status, 200);
    assert.strictEqual(verifyValid.data.verification.isValid, true);
    console.log('  PASS (9a): Valid certificate verified against blockchain anchor.');

    // 9b: Tampered hash verification
    const tamperedHash = '0x' + '9'.repeat(64);
    const verifyTampered = await makeRequest('/certificates/verify', 'POST', {
      deviceId: 'DEV-2026-0003',
      certificateHash: tamperedHash,
    });
    assert.strictEqual(verifyTampered.status, 200);
    assert.strictEqual(verifyTampered.data.verification.isValid, false);
    console.log('  PASS (9b): Tampered certificate hash correctly flagged as INVALID/MISMATCH.');

    // 10. Reports & Analytics
    console.log('[Test 10] Reports & Institutional Analytics...');
    const summary = await makeRequest('/reports/summary', 'GET', null, adminToken);
    assert.strictEqual(summary.status, 200);
    assert(summary.data.summary.totalDevices >= 9);
    console.log(`  PASS: Summary retrieved. Total devices: ${summary.data.summary.totalDevices}, Blockchain verified: ${summary.data.summary.blockchainVerifiedCount}`);

    console.log('------------------------------------------------------------');
    console.log('   ALL 10 AUTOMATED INTEGRATION TESTS PASSED (100% SUCCESS) ');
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
