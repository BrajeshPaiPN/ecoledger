const http = require('http');
const runTestSuite = require('./api.test');

// Start server in-process
require('../server');

function waitForServer(retries = 20, delayMs = 300) {
  return new Promise((resolve, reject) => {
    function attempt(n) {
      const req = http.get('http://localhost:5000/api/health', (res) => {
        if (res.statusCode === 200) {
          resolve();
        } else {
          retryOrFail(n);
        }
      });
      req.on('error', () => retryOrFail(n));
      req.end();
    }

    function retryOrFail(n) {
      if (n <= 0) {
        return reject(new Error('Server did not become ready in time'));
      }
      setTimeout(() => attempt(n - 1), delayMs);
    }

    attempt(retries);
  });
}

async function main() {
  console.log('[TestRunner] Waiting for server to initialize...');
  await waitForServer();
  console.log('[TestRunner] Server is ready. Executing integration test suite...');
  await runTestSuite();
  console.log('[TestRunner] Integration tests finished. Exiting.');
  process.exit(0);
}

main().catch((err) => {
  console.error('[TestRunner] Test suite execution failed:', err);
  process.exit(1);
});
