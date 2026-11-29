const hre = require("hardhat");

async function main() {
  console.log("Deploying EcoLedgerDisposalRegistry to Polygon Amoy Testnet...");

  const EcoLedgerDisposalRegistry = await hre.ethers.getContractFactory("EcoLedgerDisposalRegistry");
  const contract = await EcoLedgerDisposalRegistry.deploy();

  await contract.waitForDeployment();
  const address = await contract.getAddress();

  console.log(`[SUCCESS] EcoLedgerDisposalRegistry deployed at address: ${address}`);
  console.log("Save this address in your backend .env under CONTRACT_ADDRESS=" + address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
