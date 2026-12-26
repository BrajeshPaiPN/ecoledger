const { ethers } = require('ethers');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

async function main() {
  const privateKey = (process.env.DEPLOYER_PRIVATE_KEY || '').trim();
  const rpcUrl =
    process.env.POLYGON_RPC_URL && !process.env.POLYGON_RPC_URL.includes('127.0.0.1')
      ? process.env.POLYGON_RPC_URL
      : 'https://polygon-amoy-bor-rpc.publicnode.com';

  if (!privateKey) {
    throw new Error('DEPLOYER_PRIVATE_KEY is missing in Ecoledger/backend/.env');
  }

  const wallet = new ethers.Wallet(privateKey);
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const [network, balance] = await Promise.all([
    provider.getNetwork(),
    provider.getBalance(wallet.address),
  ]);

  const formatted = ethers.formatEther(balance);
  console.log(`Address : ${wallet.address}`);
  console.log(`RPC     : ${rpcUrl}`);
  console.log(`ChainID : ${network.chainId}`);
  console.log(`Balance : ${formatted} POL`);

  if (balance > 0n) {
    console.log('STATUS  : FUNDED_AND_READY_FOR_DEPLOY');
  } else {
    console.log('STATUS  : UNFUNDED_CLAIM_TEST_POL_FIRST');
    process.exitCode = 2;
  }
}

main().catch((err) => {
  console.error('[Balance Check Error]', err.message || err);
  process.exitCode = 1;
});
