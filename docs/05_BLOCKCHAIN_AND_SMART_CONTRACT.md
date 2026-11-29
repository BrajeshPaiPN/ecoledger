# Blockchain Integration & Smart Contract Architecture
## Polygon Testnet Disposal Proof & Cryptographic Integrity
**Course:** Database Management Systems (CD252IA)  
**Authors:** Amogh H (1RV24CS032) & Brajesh Pai (1RV23CS068)  
**Department of Computer Science & Engineering, RV College of Engineering®**

---

## 1. Decentralized Verification Philosophy

In traditional institutional setups, disposal certificates are issued as paper forms or unverified PDF receipts from scrap contractors. These documents suffer from three major vulnerabilities:
1. **Post-facto Alteration:** Quantities, device serial numbers, or dates can be modified without trace.
2. **Double-Claiming:** An informal recycler can claim a device was legally demanufactured while secretly dumping it in unauthorized landfills.
3. **No Independent Auditability:** Regulators (CPCB, KSPCB) must trust internal spreadsheets without cryptographic verification.

EcoLedger solves this using **Decentralized Anchoring on Polygon Testnet**:
- The centralized system retains detailed asset history in MySQL and MongoDB.
- Only the **cryptographic SHA-256 hash** of the canonical disposal certificate payload is recorded on-chain.
- **Zero Personally Identifiable Information (PII)** is published on the public blockchain, strictly preserving institutional privacy while providing mathematical non-repudiation.

---

## 2. Solidity Smart Contract Specification

**Contract Name:** `EcoLedgerDisposalRegistry.sol`  
**Solidity Version:** `^0.8.20`  
**Target Chain:** Polygon Amoy Testnet (Chain ID: `80002`)  
**License:** MIT  

### 2.1 State Structure
```solidity
struct DisposalRecord {
    string certificateNumber;
    string deviceId;
    bytes32 certificateHash;
    string recyclerId;
    string disposalMethod;
    uint256 timestamp;
    uint256 blockNumber;
    address recordedBy;
    bool exists;
    bool isRevoked;
    string revocationReason;
}
```

### 2.2 Core Functions
1. `recordDisposal(...)`:
   - Validates certifier authorization (`onlyAuthorized` modifier).
   - Enforces single-disposal per device (`!recordsByDevice[_deviceId].exists`).
   - Enforces cryptographic hash uniqueness (`!recordedHashes[_certificateHash]`).
   - Emits `CertificateRecorded` event and records block timestamp.
2. `verifyCertificate(string _deviceId, bytes32 _certificateHash)`:
   - View function (zero gas cost for auditors).
   - Compares candidate hash with on-chain anchored hash.
   - Returns boolean `isValid`, revocation status, block number, timestamp, and certifier address.
3. `revokeCertificate(string _deviceId, string _reason)`:
   - Restricts to contract owner in case of audited recycler irregularities.

---

## 3. Canonical Payload & Hashing Protocol

To guarantee that two independent parties compute the exact same hash for an authentic document, EcoLedger enforces **canonical lexicographical key ordering**:

```json
{
  "authority": "CPCB / KSPCB E-Waste Rules 2022 Schedule II",
  "brand": "Dell",
  "category": "Rackmount Server",
  "certificateNumber": "CERT-2026-0003-8419",
  "department": "Computer Science & Engineering",
  "deviceId": "DEV-2026-0003",
  "disposalDate": "2026-11-29",
  "disposalMethod": "E-Waste Smelting & Rare Earth Metal Recovery",
  "licenseNumber": "KSPCB/REG/EW/2022/048",
  "model": "PowerEdge R740 Server",
  "recyclerName": "CleanEwaste Management Ltd",
  "recyclerOrganization": "CleanEwaste Green Technologies India",
  "serialNumber": "PE-R740-00912"
}
```

### Hash Computation:
$$\text{Payload String } S = \text{CanonicalJSON}(P)$$
$$\text{Certificate Hash } H = \text{SHA-256}(S) \implies \text{0x7f48... (32 bytes)}$$

---

## 4. Tamper Detection Mathematical Proof

Suppose an attacker alters a single character in the certificate (for instance, changing `disposalMethod` from `"Smelting"` to `"Landfill"`):
- Original Payload: $P$
- Altered Payload: $P'$ where Hamming distance $d(P, P') \ge 1$ bit.
- By the avalanche property of SHA-256:
  $$H' = \text{SHA-256}(P') \neq H$$
- The verification contract evaluates:
  $$\text{record.certificateHash} == H' \implies \text{FALSE}$$
- The EcoLedger UI immediately alerts the user with:
  `DISCREPANCY DETECTED: HASH MISMATCH. CERTIFICATE IS TAMPERED OR INVALID.`

---

## 5. Offline Resilient Architecture

To guarantee smooth demonstration even when testing in offline, air-gapped, or campus sandbox environments with zero testnet gas funds:
1. `BlockchainService` probes the RPC endpoint.
2. If live Polygon RPC is active and credentials exist in `.env`, transactions are mined on-chain using `ethers.JsonRpcProvider`.
3. If offline, the service transparently switches to the **Resilient Simulation Engine**, maintaining a local append-only cryptographic ledger (`backend/data/simulated_blockchain.json`) with authentic SHA-256 hashes and deterministic block proofs.
4. The system never crashes or freezes during viva evaluations.
