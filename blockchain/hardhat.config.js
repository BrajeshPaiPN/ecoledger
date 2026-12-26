require('@nomicfoundation/hardhat-ethers');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

const amoyRpc =
  process.env.POLYGON_RPC_URL && !process.env.POLYGON_RPC_URL.includes('127.0.0.1')
    ? process.env.POLYGON_RPC_URL
    : 'https://polygon-amoy-bor-rpc.publicnode.com';

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: '0.8.20',
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    hardhat: {
      chainId: 31337,
    },
    localhost: {
      url: 'http://127.0.0.1:8545',
      chainId: 31337,
    },
    polygonAmoy: {
      url: amoyRpc,
      accounts: process.env.DEPLOYER_PRIVATE_KEY ? [process.env.DEPLOYER_PRIVATE_KEY] : [],
      chainId: 80002,
    },
  },
  paths: {
    sources: './contracts',
    artifacts: './artifacts',
    cache: './cache',
  },
};
