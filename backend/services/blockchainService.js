const { ethers } = require('ethers');
const crypto = require('crypto');
const contractAbi = require('../config/contractAbi.json');

class BlockchainService {
  constructor() {
    this.networkName = process.env.BLOCKCHAIN_NETWORK || 'Local Polygon EVM Node';
    this.chainId = parseInt(process.env.BLOCKCHAIN_CHAIN_ID || '31337', 10);
    this.rpcUrl = process.env.POLYGON_RPC_URL || 'http://127.0.0.1:8545';
    this.contractAddress = process.env.CONTRACT_ADDRESS || '';
    this.privateKey = process.env.DEPLOYER_PRIVATE_KEY || '';

    this.provider = null;
    this.wallet = null;
    this.readContract = null;
    this.contract = null;
    this.isLiveConnected = false;
    this.mode = 'DISCONNECTED';
    this.explorerBaseUrl = null;
    this._txQueue = Promise.resolve();
  }

  _enqueueTx(fn) {
    const run = this._txQueue.then(fn, fn);
    this._txQueue = run.catch(() => {});
    return run;
  }

  async init() {
    // Refresh env in case .env was loaded/updated before init()
    this.networkName = process.env.BLOCKCHAIN_NETWORK || 'Local Polygon EVM Node';
    this.rpcUrl = process.env.POLYGON_RPC_URL || 'http://127.0.0.1:8545';
    this.contractAddress = (process.env.CONTRACT_ADDRESS || '').trim();
    this.privateKey = (process.env.DEPLOYER_PRIVATE_KEY || '').trim();

    if (!this.rpcUrl || !this.contractAddress) {
      this.isLiveConnected = false;
      this.mode = 'DISCONNECTED';
      console.warn('[BlockchainService] Missing POLYGON_RPC_URL or CONTRACT_ADDRESS. On-chain anchoring disabled until deployed.');
      return false;
    }

    try {
      this.provider = new ethers.JsonRpcProvider(this.rpcUrl, undefined, { cacheTimeout: -1 });
      const net = await this.provider.getNetwork();
      this.chainId = Number(net.chainId);
      this.explorerBaseUrl = this.chainId === 80002 ? 'https://amoy.polygonscan.com' : null;
      this.mode = this.chainId === 80002 ? 'LIVE_POLYGON_AMOY' : 'LOCAL_POLYGON_EVM';
      if (this.chainId === 80002 && !process.env.BLOCKCHAIN_NETWORK) {
        this.networkName = 'Polygon Amoy Testnet';
      }

      const code = await this.provider.getCode(this.contractAddress);
      if (!code || code === '0x') {
        throw new Error(`No contract bytecode found at ${this.contractAddress} on chain ${this.chainId}`);
      }

      this.readContract = new ethers.Contract(this.contractAddress, contractAbi, this.provider);

      if (this.privateKey && this.privateKey.length === 66) {
        this.wallet = new ethers.Wallet(this.privateKey, this.provider);
        this.contract = new ethers.Contract(this.contractAddress, contractAbi, this.wallet);
      } else {
        this.wallet = null;
        this.contract = null;
      }

      await this.provider.getBlockNumber();
      this.isLiveConnected = true;
      console.log(
        `[BlockchainService] Connected (${this.mode}) | Chain ID: ${this.chainId} | Contract: ${this.contractAddress}`
      );
      return true;
    } catch (err) {
      this.isLiveConnected = false;
      this.mode = 'DISCONNECTED';
      console.error(`[BlockchainService] EVM connection failed (${err.message}).`);
      return false;
    }
  }

  async getFeeOverrides() {
    if (this.chainId !== 80002 || !this.provider) return {};
    try {
      const feeData = await this.provider.getFeeData();
      const minPriority = ethers.parseUnits('30', 'gwei');
      const maxPriorityFeePerGas =
        feeData.maxPriorityFeePerGas && feeData.maxPriorityFeePerGas > minPriority
          ? feeData.maxPriorityFeePerGas
          : minPriority;
      const baseFee = feeData.gasPrice || ethers.parseUnits('30', 'gwei');
      const maxFeePerGas = baseFee * 2n + maxPriorityFeePerGas;
      return { maxPriorityFeePerGas, maxFeePerGas };
    } catch {
      return {
        maxPriorityFeePerGas: ethers.parseUnits('30', 'gwei'),
        maxFeePerGas: ethers.parseUnits('65', 'gwei'),
      };
    }
  }

  formatBytes32Hash(hash) {
    let h = String(hash || '').trim();
    if (!h.startsWith('0x')) h = '0x' + h;
    if (h.length !== 66) h = ethers.zeroPadValue(h, 32);
    return h.toLowerCase();
  }

  getExplorerTxUrl(txHash) {
    if (!this.explorerBaseUrl || !txHash) return null;
    return `${this.explorerBaseUrl}/tx/${txHash}`;
  }

  getExplorerContractUrl() {
    if (!this.explorerBaseUrl || !this.contractAddress) return null;
    return `${this.explorerBaseUrl}/address/${this.contractAddress}`;
  }

  /**
   * Computes SHA-256 hash of canonical certificate data
   */
  computeCertificateHash(certificateData) {
    const canonicalString = JSON.stringify(certificateData, Object.keys(certificateData).sort());
    return '0x' + crypto.createHash('sha256').update(canonicalString).digest('hex');
  }

  /**
   * Submit certificate hash directly on-chain via EcoLedgerDisposalRegistry.recordDisposal
   */
  async anchorDisposalCertificate({
    deviceId,
    certificateNumber,
    certificateHash,
    recyclerId,
    disposalMethod,
  }) {
    if (!this.isLiveConnected || !this.contract) {
      throw new Error(
        'Blockchain RPC or deployed EcoLedgerDisposalRegistry contract signer is unavailable. Start the EVM node / configure DEPLOYER_PRIVATE_KEY and CONTRACT_ADDRESS.'
      );
    }

    const formattedHash = this.formatBytes32Hash(certificateHash);
    return this._enqueueTx(async () => {
      const overrides = await this.getFeeOverrides();
      const nonce = await this.provider.getTransactionCount(this.wallet.address, 'pending');

      const tx = await this.contract.recordDisposal(
        deviceId,
        certificateNumber,
        formattedHash,
        recyclerId || 'RECYCLER-DEFAULT',
        disposalMethod || 'CERTIFIED_RECYCLING',
        { ...overrides, nonce }
      );
      const receipt = await tx.wait();
      const block = await this.provider.getBlock(receipt.blockNumber);

      return {
        success: true,
        txHash: receipt.hash,
        blockNumber: Number(receipt.blockNumber),
        contractAddress: this.contractAddress,
        network: this.networkName,
        chainId: this.chainId,
        certificateHash: formattedHash,
        mode: this.mode,
        timestamp: block ? Number(block.timestamp) : Math.floor(Date.now() / 1000),
        gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : '0',
        recordedBy: this.wallet.address,
        explorerTxUrl: this.getExplorerTxUrl(receipt.hash),
        explorerContractUrl: this.getExplorerContractUrl(),
      };
    });
  }

  /**
   * Validates an external MetaMask-signed recordDisposal transaction on-chain.
   */
  async verifyExternalTransaction({ txHash, deviceId, certificateHash }) {
    if (!this.isLiveConnected || !this.provider || !this.readContract) {
      throw new Error('Blockchain RPC is unavailable to verify MetaMask transaction.');
    }

    const receipt = await this.provider.getTransactionReceipt(txHash);
    if (!receipt || receipt.status !== 1) {
      throw new Error(`On-chain transaction '${txHash}' not found or reverted.`);
    }
    if (!receipt.to || receipt.to.toLowerCase() !== this.contractAddress.toLowerCase()) {
      throw new Error('Transaction target address does not match EcoLedgerDisposalRegistry contract.');
    }

    const formattedHash = this.formatBytes32Hash(certificateHash);
    const verification = await this.verifyDisposalCertificate(deviceId, formattedHash);
    if (!verification.isValid) {
      throw new Error('On-chain state verification failed after MetaMask transaction.');
    }

    const block = await this.provider.getBlock(receipt.blockNumber);

    return {
      success: true,
      txHash: receipt.hash,
      blockNumber: Number(receipt.blockNumber),
      contractAddress: this.contractAddress,
      network: this.networkName,
      chainId: this.chainId,
      certificateHash: formattedHash,
      mode: `${this.mode}_METAMASK`,
      timestamp: block ? Number(block.timestamp) : Math.floor(Date.now() / 1000),
      gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : '0',
      recordedBy: receipt.from,
      explorerTxUrl: this.getExplorerTxUrl(receipt.hash),
      explorerContractUrl: this.getExplorerContractUrl(),
    };
  }

  /**
   * Verify certificate hash against real on-chain smart contract storage.
   */
  async verifyDisposalCertificate(deviceId, candidateHash) {
    if (!this.isLiveConnected || !this.readContract) {
      throw new Error('Blockchain RPC or contract is unavailable for on-chain verification.');
    }

    const formattedCandidate = this.formatBytes32Hash(candidateHash);
    const result = await this.readContract.verifyCertificate(deviceId, formattedCandidate);
    const [
      isValid,
      isRevoked,
      timestamp,
      blockNumber,
      recordedBy,
      certificateNumber,
      recyclerId,
      disposalMethod,
    ] = result;

    if (Number(timestamp) === 0) {
      return {
        isValid: false,
        isRevoked: false,
        revocationReason: '',
        deviceId,
        candidateHash: formattedCandidate,
        recordedHash: null,
        network: this.networkName,
        chainId: this.chainId,
        contractAddress: this.contractAddress,
        explorerContractUrl: this.getExplorerContractUrl(),
        message: 'No on-chain disposal record found for this device ID.',
        status: 'RECORD_NOT_FOUND',
        verifiedAt: new Date().toISOString(),
      };
    }

    const fullRecord = await this.readContract.getDisposalRecord(deviceId);
    const recordedHash = String(fullRecord.certificateHash).toLowerCase();
    const revocationReason = fullRecord.revocationReason || '';

    return {
      isValid: Boolean(isValid),
      isRevoked: Boolean(isRevoked),
      revocationReason,
      deviceId,
      certificateNumber,
      candidateHash: formattedCandidate,
      recordedHash,
      blockNumber: Number(blockNumber),
      timestamp: Number(timestamp),
      recordedBy,
      recyclerId,
      disposalMethod,
      network: this.networkName,
      chainId: this.chainId,
      contractAddress: this.contractAddress,
      explorerContractUrl: this.getExplorerContractUrl(),
      verifiedAt: new Date().toISOString(),
      status: isValid ? 'VALID_ON_CHAIN' : isRevoked ? 'REVOKED_ON_CHAIN' : 'TAMPERED_OR_HASH_MISMATCH',
      details: isValid
        ? 'Cryptographic certificate hash matches immutable EVM smart contract state.'
        : isRevoked
          ? `Certificate was revoked on-chain${revocationReason ? ': ' + revocationReason : '.'}`
          : 'Discrepancy detected: candidate hash does not match on-chain recorded SHA-256 hash.',
    };
  }

  /**
   * Revoke an anchored disposal certificate on-chain (onlyOwner).
   */
  async revokeDisposalCertificate(deviceId, reason) {
    if (!this.isLiveConnected || !this.contract) {
      throw new Error('Blockchain contract signer is unavailable to revoke certificate.');
    }

    return this._enqueueTx(async () => {
      const overrides = await this.getFeeOverrides();
      const nonce = await this.provider.getTransactionCount(this.wallet.address, 'pending');
      const tx = await this.contract.revokeCertificate(
        deviceId,
        reason || 'Revoked by Institutional Compliance Officer',
        { ...overrides, nonce }
      );
      const receipt = await tx.wait();

      return {
        success: true,
        txHash: receipt.hash,
        blockNumber: Number(receipt.blockNumber),
        gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : '0',
        explorerTxUrl: this.getExplorerTxUrl(receipt.hash),
      };
    });
  }

  async getOnChainRecordCount() {
    if (!this.isLiveConnected || !this.readContract) return 0;
    try {
      const events = await this.readContract.queryFilter(
        this.readContract.filters.CertificateRecorded(),
        0,
        'latest'
      );
      return events.length;
    } catch {
      return 0;
    }
  }

  async getDeviceAnchorTxHash(deviceId) {
    if (!this.isLiveConnected || !this.readContract) return null;
    try {
      const events = await this.readContract.queryFilter(
        this.readContract.filters.CertificateRecorded(deviceId),
        0,
        'latest'
      );
      if (events && events.length > 0) {
        return events[events.length - 1].transactionHash;
      }
      return null;
    } catch {
      return null;
    }
  }

  async getChainStatus() {
    let walletBalancePol = null;
    let currentBlockNumber = null;

    if (this.isLiveConnected && this.provider) {
      try {
        currentBlockNumber = await this.provider.getBlockNumber();
        if (this.wallet) {
          const bal = await this.provider.getBalance(this.wallet.address);
          walletBalancePol = Number(ethers.formatEther(bal)).toFixed(4);
        }
      } catch {
        // ignore transient RPC read error
      }
    }

    return {
      connected: this.isLiveConnected,
      mode: this.mode,
      networkName: this.networkName,
      chainId: this.chainId,
      rpcUrl: this.rpcUrl,
      contractAddress: this.contractAddress || null,
      walletAddress: this.wallet ? this.wallet.address : null,
      walletBalancePol,
      currentBlockNumber,
      explorerBaseUrl: this.explorerBaseUrl,
      explorerContractUrl: this.getExplorerContractUrl(),
      abi: contractAbi,
    };
  }
}

module.exports = new BlockchainService();
