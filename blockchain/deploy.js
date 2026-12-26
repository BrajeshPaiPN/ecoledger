const hre = require('hardhat');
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

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  if (!deployer) {
    throw new Error(
      'No deployer signer available. Set DEPLOYER_PRIVATE_KEY in Ecoledger/backend/.env (or run `npm run wallet:generate` inside blockchain/).'
    );
  }

  const network = await hre.ethers.provider.getNetwork();
  const chainId = Number(network.chainId);
  const isAmoy = chainId === 80002;
  const networkLabel = isAmoy ? 'Polygon Amoy Testnet' : 'Local Polygon EVM Node';

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`Deploying EcoLedgerDisposalRegistry to ${networkLabel} (Chain ID: ${chainId})...`);
  console.log(`Deployer address: ${deployer.address}`);
  console.log(`Deployer balance: ${hre.ethers.formatEther(balance)} POL`);

  if (balance === 0n) {
    throw new Error(
      `Deployer wallet ${deployer.address} has 0 POL. Claim free test POL at https://faucet.polygon.technology/ and retry.`
    );
  }

  const EcoLedgerDisposalRegistry = await hre.ethers.getContractFactory('EcoLedgerDisposalRegistry');
  let overrides = {};
  if (isAmoy) {
    const feeData = await hre.ethers.provider.getFeeData();
    const minPriority = hre.ethers.parseUnits('26', 'gwei');
    const maxPriorityFeePerGas =
      feeData.maxPriorityFeePerGas && feeData.maxPriorityFeePerGas > minPriority
        ? feeData.maxPriorityFeePerGas
        : minPriority;
    const baseFee = feeData.gasPrice || hre.ethers.parseUnits('35', 'gwei');
    const computedMax = baseFee * 2n + maxPriorityFeePerGas;
    const minMax = hre.ethers.parseUnits('35', 'gwei');
    overrides = {
      maxPriorityFeePerGas,
      maxFeePerGas: computedMax > minMax ? computedMax : minMax,
    };
  }

  const contract = await EcoLedgerDisposalRegistry.deploy(overrides);
  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  const deployTx = contract.deploymentTransaction();
  const receipt = deployTx ? await deployTx.wait() : null;

  console.log(`[SUCCESS] EcoLedgerDisposalRegistry deployed at: ${contractAddress}`);
  if (receipt) {
    console.log(`Deployment Tx: ${receipt.hash} (Block #${receipt.blockNumber})`);
  }

  // Sync compiled ABI into backend/config/contractAbi.json
  const artifactPath = path.join(
    __dirname,
    'artifacts/contracts/EcoLedgerDisposalRegistry.sol/EcoLedgerDisposalRegistry.json'
  );
  if (fs.existsSync(artifactPath)) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const abiTarget = path.join(__dirname, '../backend/config/contractAbi.json');
    fs.writeFileSync(abiTarget, JSON.stringify(artifact.abi, null, 2));
    console.log(`Synced compiled ABI -> ${abiTarget}`);
  }

  // Write deployment manifest
  const explorerBaseUrl = isAmoy ? 'https://amoy.polygonscan.com' : null;
  const manifest = {
    networkName: networkLabel,
    chainId,
    contractAddress,
    deployer: deployer.address,
    txHash: receipt ? receipt.hash : null,
    blockNumber: receipt ? Number(receipt.blockNumber) : null,
    deployedAt: new Date().toISOString(),
    explorerBaseUrl,
  };
  fs.writeFileSync(path.join(__dirname, 'deployment.json'), JSON.stringify(manifest, null, 2));

  // Update backend/.env automatically
  const envPath = path.join(__dirname, '../backend/.env');
  const rpcUrl = isAmoy
    ? process.env.POLYGON_RPC_URL && !process.env.POLYGON_RPC_URL.includes('127.0.0.1')
      ? process.env.POLYGON_RPC_URL
      : 'https://polygon-amoy-bor-rpc.publicnode.com'
    : 'http://127.0.0.1:8545';

  const envUpdates = {
    BLOCKCHAIN_NETWORK: networkLabel,
    BLOCKCHAIN_CHAIN_ID: String(chainId),
    POLYGON_RPC_URL: rpcUrl,
    CONTRACT_ADDRESS: contractAddress,
  };

  // For local Hardhat EVM, automatically store standard dev Account #0 key if not set
  if (!isAmoy && !process.env.DEPLOYER_PRIVATE_KEY) {
    envUpdates.DEPLOYER_PRIVATE_KEY =
      '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
  }

  upsertEnvFile(envPath, envUpdates);
  console.log(`Updated ${envPath} with CONTRACT_ADDRESS=${contractAddress}`);
}

main().catch((error) => {
  console.error('[Deploy Error]', error.message || error);
  process.exitCode = 1;
});
