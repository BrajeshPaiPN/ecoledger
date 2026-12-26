const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');

function upsertEnvFile(envPath, updates) {
  let lines = [];
  if (fs.existsSync(envPath)) {
    lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  } else {
    const examplePath = path.join(path.dirname(envPath), '.env.example');
    if (fs.existsSync(examplePath)) {
      lines = fs.readFileSync(examplePath, 'utf8').split(/\r?\n/);
    }
  }

  const seen = new Set();
  const nextLines = lines.map((line) => {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=/);
    if (m && Object.prototype.hasOwnProperty.call(updates, m[1])) {
      seen.add(m[1]);
      return `${m[1]}=${updates[m[1]]}`;
    }
    return line;
  });

  for (const [k, v] of Object.entries(updates)) {
    if (!seen.has(k)) {
      nextLines.push(`${k}=${v}`);
    }
  }

  fs.writeFileSync(envPath, nextLines.join('\n').replace(/\n+$/, '\n'));
}

const wallet = ethers.Wallet.createRandom();
const envPath = path.join(__dirname, '../backend/.env');

upsertEnvFile(envPath, {
  BLOCKCHAIN_NETWORK: 'Polygon Amoy Testnet',
  BLOCKCHAIN_CHAIN_ID: '80002',
  POLYGON_RPC_URL: 'https://rpc-amoy.polygon.technology',
  CONTRACT_ADDRESS: '',
  DEPLOYER_PRIVATE_KEY: wallet.privateKey,
});

console.log(`AMOY_WALLET_ADDRESS=${wallet.address}`);
console.log(`ENV_UPDATED=${envPath}`);
