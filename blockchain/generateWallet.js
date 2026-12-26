const { ethers } = require('ethers');

const wallet = ethers.Wallet.createRandom();

console.log('================================================================');
console.log('   EcoLedger Polygon Amoy Testnet Wallet Generator              ');
console.log('================================================================');
console.log('Public Address :', wallet.address);
console.log('Private Key    :', wallet.privateKey);
console.log('----------------------------------------------------------------');
console.log('Next steps to deploy live on Polygon Amoy Testnet (Chain 80002):');
console.log('1. Claim free test POL at: https://faucet.polygon.technology/');
console.log('2. Set in Ecoledger/backend/.env:');
console.log('   POLYGON_RPC_URL=https://polygon-amoy-bor-rpc.publicnode.com');
console.log(`   DEPLOYER_PRIVATE_KEY=${wallet.privateKey}`);
console.log('3. Run: cd Ecoledger/blockchain && npm run deploy:amoy');
console.log('4. Re-seed onto Amoy: cd Ecoledger/backend && npm run seed');
console.log('================================================================');
