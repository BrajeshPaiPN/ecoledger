const db = require('../database/dbAdapter');
const blockchainService = require('../services/blockchainService');
const certificateService = require('../services/certificateService');

exports.getBlockchainStatus = async (req, res) => {
  try {
    const status = await blockchainService.getChainStatus();
    res.json({ success: true, ...status });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.listCertificates = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.*, d.device_id, d.method, d.disposal_date,
              dev.brand, dev.model, dev.serial_number,
              r.name as recycler_name, r.organization as recycler_org
       FROM disposal_certificates c
       JOIN disposals d ON c.disposal_id = d.disposal_id
       JOIN devices dev ON d.device_id = dev.device_id
       JOIN recyclers r ON d.recycler_id = r.recycler_id
       ORDER BY c.issued_at DESC`
    );
    const enriched = rows.map((row) => ({
      ...row,
      explorerTxUrl: blockchainService.getExplorerTxUrl(row.on_chain_tx_hash),
    }));
    res.json({ success: true, count: enriched.length, certificates: enriched });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.verifyCertificate = async (req, res) => {
  try {
    const { deviceId, certificateHash, certificateNumber } = req.body;

    let targetDeviceId = deviceId;
    let targetHash = certificateHash;
    let knownTxHash = null;

    if (!targetHash && certificateNumber) {
      const [rows] = await db.query(
        `SELECT c.certificate_hash, c.on_chain_tx_hash, d.device_id
         FROM disposal_certificates c
         JOIN disposals d ON c.disposal_id = d.disposal_id
         WHERE c.certificate_number = ?`,
        [certificateNumber]
      );
      if (rows && rows.length > 0) {
        targetHash = rows[0].certificate_hash;
        knownTxHash = rows[0].on_chain_tx_hash;
        if (!targetDeviceId) targetDeviceId = rows[0].device_id;
      }
    } else if (targetDeviceId) {
      const [rows] = await db.query(
        `SELECT on_chain_tx_hash FROM disposals WHERE device_id = ? LIMIT 1`,
        [targetDeviceId]
      );
      if (rows && rows.length > 0) {
        knownTxHash = rows[0].on_chain_tx_hash;
      }
    }

    if (!targetDeviceId || !targetHash) {
      return res.status(400).json({
        success: false,
        error: 'Please provide either Device ID and Certificate Hash, or a valid Certificate Reference Number.',
      });
    }

    const verification = await blockchainService.verifyDisposalCertificate(targetDeviceId, targetHash);
    if (knownTxHash) {
      verification.txHash = knownTxHash;
      verification.explorerTxUrl = blockchainService.getExplorerTxUrl(knownTxHash);
    }

    if (verification.isValid) {
      await db.query(
        'UPDATE disposal_certificates SET verification_status = ? WHERE certificate_hash = ?',
        ['VERIFIED', targetHash]
      );
    } else if (verification.isRevoked) {
      await db.query(
        'UPDATE disposal_certificates SET verification_status = ? WHERE certificate_hash = ?',
        ['REVOKED', verification.recordedHash || targetHash]
      );
    }

    res.json({
      success: true,
      verification,
    });
  } catch (err) {
    console.error('[certificateController.verifyCertificate]', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.getPublicCertificateAudit = async (req, res) => {
  try {
    const rawQuery = String(req.params.query || '').trim();
    const candidateHash = req.query.hash ? String(req.query.hash).trim() : null;
    if (!rawQuery) {
      return res.status(400).json({ success: false, error: 'Certificate number or Device ID is required.' });
    }

    const [rows] = await db.query(
      `SELECT c.certificate_id, c.certificate_number, c.certificate_hash, c.on_chain_tx_hash,
              c.block_number, c.contract_address, c.verification_status, c.issued_at,
              d.disposal_id, d.device_id, d.method, d.disposal_date, d.remarks as disposal_remarks,
              dev.brand, dev.model, dev.serial_number, dev.current_status,
              dt.category, dp.dept_name as department,
              r.name as recycler_name, r.organization as recycler_organization, r.license_number as recycler_license
       FROM disposal_certificates c
       JOIN disposals d ON c.disposal_id = d.disposal_id
       JOIN devices dev ON d.device_id = dev.device_id
       JOIN device_types dt ON dev.type_id = dt.type_id
       JOIN departments dp ON dev.dept_id = dp.dept_id
       JOIN recyclers r ON d.recycler_id = r.recycler_id
       WHERE c.certificate_number = ? OR c.certificate_id = ? OR d.device_id = ?
       LIMIT 1`,
      [rawQuery, rawQuery, rawQuery]
    );

    if (!rows || rows.length === 0) {
      const [devRows] = await db.query(
        `SELECT dev.device_id, dev.brand, dev.model, dev.current_status, dt.category, dp.dept_name as department
         FROM devices dev
         JOIN device_types dt ON dev.type_id = dt.type_id
         JOIN departments dp ON dev.dept_id = dp.dept_id
         WHERE dev.device_id = ? LIMIT 1`,
        [rawQuery]
      );
      if (devRows && devRows.length > 0) {
        return res.status(404).json({
          success: false,
          error: `Device ${devRows[0].device_id} is registered (${devRows[0].current_status}) and has not reached certified disposal yet.`,
          assetPreview: devRows[0],
        });
      }
      return res.status(404).json({
        success: false,
        error: `No disposal certificate or device found matching '${rawQuery}'.`,
      });
    }

    const cert = rows[0];
    const hashToCheck = candidateHash || cert.certificate_hash;
    let verification;
    try {
      verification = await blockchainService.verifyDisposalCertificate(cert.device_id, hashToCheck);
      if (cert.on_chain_tx_hash) {
        verification.txHash = cert.on_chain_tx_hash;
        verification.explorerTxUrl = blockchainService.getExplorerTxUrl(cert.on_chain_tx_hash);
      }

      if (!candidateHash) {
        if (verification.isValid && cert.verification_status !== 'VERIFIED') {
          await db.query(
            'UPDATE disposal_certificates SET verification_status = ? WHERE certificate_id = ?',
            ['VERIFIED', cert.certificate_id]
          );
          cert.verification_status = 'VERIFIED';
        } else if (verification.isRevoked && cert.verification_status !== 'REVOKED') {
          await db.query(
            'UPDATE disposal_certificates SET verification_status = ? WHERE certificate_id = ?',
            ['REVOKED', cert.certificate_id]
          );
          cert.verification_status = 'REVOKED';
        }
      }
    } catch (chainErr) {
      verification = {
        isValid: false,
        isRevoked: cert.verification_status === 'REVOKED',
        chainUnavailable: true,
        deviceId: cert.device_id,
        certificateNumber: cert.certificate_number,
        candidateHash: hashToCheck,
        recordedHash: cert.certificate_hash,
        txHash: cert.on_chain_tx_hash,
        blockNumber: cert.block_number,
        network: blockchainService.networkName,
        chainId: blockchainService.chainId,
        contractAddress: cert.contract_address,
        status: 'CHAIN_UNAVAILABLE',
        details: chainErr.message || 'Live EVM RPC unavailable; displaying off-chain relational certificate record.',
      };
    }

    res.json({
      success: true,
      certificate: {
        ...cert,
        explorerTxUrl: blockchainService.getExplorerTxUrl(cert.on_chain_tx_hash),
        pdfUrl: `/api/certificates/${encodeURIComponent(cert.certificate_number)}/pdf`,
      },
      verification,
    });
  } catch (err) {
    console.error('[certificateController.getPublicCertificateAudit]', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.revokeCertificate = async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { reason } = req.body;
    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ success: false, error: 'Revocation reason is required.' });
    }

    const receipt = await blockchainService.revokeDisposalCertificate(deviceId, String(reason).trim());

    const [dspRows] = await db.query('SELECT disposal_id FROM disposals WHERE device_id = ?', [deviceId]);
    if (dspRows && dspRows.length > 0) {
      await db.query(
        'UPDATE disposal_certificates SET verification_status = ? WHERE disposal_id = ?',
        ['REVOKED', dspRows[0].disposal_id]
      );
    }

    res.json({
      success: true,
      message: `Certificate for '${deviceId}' revoked on-chain.`,
      receipt,
    });
  } catch (err) {
    console.error('[certificateController.revokeCertificate]', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.downloadPdfCertificate = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(
      `SELECT c.*, d.method, d.disposal_date, d.remarks as disposal_remarks,
              dev.device_id, dev.serial_number, dev.brand, dev.model,
              dt.category, dp.dept_name as department,
              r.name as recycler_name, r.organization as recycler_organization, r.license_number as recycler_license
       FROM disposal_certificates c
       JOIN disposals d ON c.disposal_id = d.disposal_id
       JOIN devices dev ON d.device_id = dev.device_id
       JOIN device_types dt ON dev.type_id = dt.type_id
       JOIN departments dp ON dev.dept_id = dp.dept_id
       JOIN recyclers r ON d.recycler_id = r.recycler_id
       WHERE c.certificate_id = ? OR c.certificate_number = ? OR c.disposal_id = ?`,
      [id, id, id]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Certificate record not found.' });
    }

    const cert = rows[0];

    const frontendBase = process.env.FRONTEND_URL || 'http://localhost:3000';
    const qrPayload = `${frontendBase}/verify?cert=${encodeURIComponent(cert.certificate_number)}&device=${encodeURIComponent(cert.device_id)}&hash=${encodeURIComponent(cert.certificate_hash)}`;
    const qrCodeDataUrl = await require('qrcode').toDataURL(qrPayload, {
      margin: 1,
      color: { dark: '#111827', light: '#FFFFFF' },
    });

    const certData = {
      certificateNumber: cert.certificate_number,
      disposalDate: cert.disposal_date,
      deviceId: cert.device_id,
      serialNumber: cert.serial_number,
      brand: cert.brand,
      model: cert.model,
      category: cert.category,
      department: cert.department,
      recyclerName: cert.recycler_name,
      recyclerOrganization: cert.recycler_organization,
      recyclerLicense: cert.recycler_license,
      disposalMethod: cert.method,
      certificateHash: cert.certificate_hash,
      txHash: cert.on_chain_tx_hash,
      blockNumber: cert.block_number,
      contractAddress: cert.contract_address,
      network: blockchainService.networkName,
      chainId: blockchainService.chainId,
      qrCodeDataUrl,
    };

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${cert.certificate_number}.pdf"`);

    certificateService.generatePdfDocument(certData, res);
  } catch (err) {
    console.error('[certificateController.downloadPdfCertificate]', err);
    res.status(500).json({ success: false, error: err.message });
  }
};
