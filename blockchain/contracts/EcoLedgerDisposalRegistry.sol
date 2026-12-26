// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title EcoLedgerDisposalRegistry
 * @dev Tamper-evident on-chain disposal registry for the EcoLedger Smart E-Waste Management System.
 * Records SHA-256 cryptographic hashes of verified e-waste disposal certificates on Polygon testnet.
 */
contract EcoLedgerDisposalRegistry {
    address public owner;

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

    // Mapping from deviceId => DisposalRecord
    mapping(string => DisposalRecord) private recordsByDevice;

    // Mapping from certificateNumber => deviceId
    mapping(string => string) private deviceByCertificateNumber;

    // Mapping from certificateHash => bool (to ensure hash uniqueness)
    mapping(bytes32 => bool) private recordedHashes;

    // Authorized certifier addresses
    mapping(address => bool) public authorizedCertifiers;

    event CertificateRecorded(
        string indexed deviceId,
        string certificateNumber,
        bytes32 indexed certificateHash,
        string recyclerId,
        string disposalMethod,
        uint256 timestamp,
        address indexed recordedBy
    );

    event CertificateRevoked(
        string indexed deviceId,
        string certificateNumber,
        string reason,
        uint256 timestamp,
        address indexed revokedBy
    );

    event CertifierAuthorizationChanged(address indexed certifier, bool isAuthorized);

    modifier onlyOwner() {
        require(msg.sender == owner, "EcoLedger: caller is not the owner");
        _;
    }

    modifier onlyAuthorized() {
        require(msg.sender == owner || authorizedCertifiers[msg.sender], "EcoLedger: unauthorized certifier");
        _;
    }

    constructor() {
        owner = msg.sender;
        authorizedCertifiers[msg.sender] = true;
    }

    function setCertifierAuthorization(address certifier, bool authorized) external onlyOwner {
        require(certifier != address(0), "EcoLedger: invalid address");
        authorizedCertifiers[certifier] = authorized;
        emit CertifierAuthorizationChanged(certifier, authorized);
    }

    /**
     * @notice Records an authenticated e-waste disposal certificate hash.
     * @param _deviceId Unique institutional device identifier
     * @param _certificateNumber Formatted human-readable certificate reference
     * @param _certificateHash SHA-256 hash of the canonical certificate payload
     * @param _recyclerId Registered authorized recycler identifier
     * @param _disposalMethod Method employed (e.g. Chemical neutralization, High-temp incineration, Shredding & smelting)
     */
    function recordDisposal(
        string memory _deviceId,
        string memory _certificateNumber,
        bytes32 _certificateHash,
        string memory _recyclerId,
        string memory _disposalMethod
    ) external onlyAuthorized returns (bool) {
        require(bytes(_deviceId).length > 0, "EcoLedger: deviceId cannot be empty");
        require(bytes(_certificateNumber).length > 0, "EcoLedger: certificateNumber cannot be empty");
        require(_certificateHash != bytes32(0), "EcoLedger: invalid certificate hash");
        require(!recordsByDevice[_deviceId].exists, "EcoLedger: device already has recorded disposal");
        require(!recordedHashes[_certificateHash], "EcoLedger: certificate hash already anchored");

        DisposalRecord memory newRecord = DisposalRecord({
            certificateNumber: _certificateNumber,
            deviceId: _deviceId,
            certificateHash: _certificateHash,
            recyclerId: _recyclerId,
            disposalMethod: _disposalMethod,
            timestamp: block.timestamp,
            blockNumber: block.number,
            recordedBy: msg.sender,
            exists: true,
            isRevoked: false,
            revocationReason: ""
        });

        recordsByDevice[_deviceId] = newRecord;
        deviceByCertificateNumber[_certificateNumber] = _deviceId;
        recordedHashes[_certificateHash] = true;

        emit CertificateRecorded(
            _deviceId,
            _certificateNumber,
            _certificateHash,
            _recyclerId,
            _disposalMethod,
            block.timestamp,
            msg.sender
        );

        return true;
    }

    /**
     * @notice Verifies whether a given device and certificate hash match the on-chain anchor.
     * @param _deviceId Device identifier to query
     * @param _certificateHash SHA-256 hash of candidate certificate
     */
    function verifyCertificate(
        string memory _deviceId,
        bytes32 _certificateHash
    ) external view returns (
        bool isValid,
        bool isRevoked,
        uint256 timestamp,
        uint256 blockNumber,
        address recordedBy,
        string memory certificateNumber,
        string memory recyclerId,
        string memory disposalMethod
    ) {
        DisposalRecord memory record = recordsByDevice[_deviceId];
        if (!record.exists) {
            return (false, false, 0, 0, address(0), "", "", "");
        }

        bool hashMatches = (record.certificateHash == _certificateHash);
        return (
            hashMatches && !record.isRevoked,
            record.isRevoked,
            record.timestamp,
            record.blockNumber,
            record.recordedBy,
            record.certificateNumber,
            record.recyclerId,
            record.disposalMethod
        );
    }

    /**
     * @notice Retrieves the full disposal record for a given device.
     */
    function getDisposalRecord(string memory _deviceId) external view returns (DisposalRecord memory) {
        require(recordsByDevice[_deviceId].exists, "EcoLedger: no record found for device");
        return recordsByDevice[_deviceId];
    }

    /**
     * @notice Check whether a given certificate hash exists in the registry.
     */
    function isHashRegistered(bytes32 _certificateHash) external view returns (bool) {
        return recordedHashes[_certificateHash];
    }

    /**
     * @notice Revoke a certificate in case of audited irregularities.
     */
    function revokeCertificate(
        string memory _deviceId,
        string memory _reason
    ) external onlyOwner {
        require(recordsByDevice[_deviceId].exists, "EcoLedger: record does not exist");
        require(!recordsByDevice[_deviceId].isRevoked, "EcoLedger: already revoked");
        recordsByDevice[_deviceId].isRevoked = true;
        recordsByDevice[_deviceId].revocationReason = _reason;

        emit CertificateRevoked(
            _deviceId,
            recordsByDevice[_deviceId].certificateNumber,
            _reason,
            block.timestamp,
            msg.sender
        );
    }
}
