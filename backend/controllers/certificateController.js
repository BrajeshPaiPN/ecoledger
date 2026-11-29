const db = require('../database/dbAdapter');
const blockchainService = require('../services/blockchainService');
const certificateService = require('../services/certificateService');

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
    res.json({ success: true, count: rows.length, certificates: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.verifyCertificate = async (req, res) => {
  try {
    const { deviceId, certificateHash, certificateNumber } = req.body;

    let targetDeviceId = deviceId;
    let targetHash = certificateHash;

    // If only certificateNumber was passed, look up hash and device
    if (!targetHash && certificateNumber) {
      const [rows] = await db.query(
        `SELECT c.certificate_hash, d.device_id 
         FROM disposal_certificates c
         JOIN disposals d ON c.disposal_id = d.disposal_id
         WHERE c.certificate_number = ?`,
        [certificateNumber]
      );
      if (rows && rows.length > 0) {
        targetHash = rows[0].certificate_hash;
        if (!targetDeviceId) targetDeviceId = rows[0].device_id;
      }
    }

    if (!targetDeviceId || !targetHash) {
      return res.status(400).json({
        success: false,
        error: 'Please provide either Device ID and Certificate Hash, or a valid Certificate Reference Number.',
      });
    }

    // Verify on blockchain (Polygon Testnet / Simulated Node)
    const verification = await blockchainService.verifyDisposalCertificate(targetDeviceId, targetHash);

    // Update status in relational database if verified
    if (verification.isValid) {
      await db.query(
        'UPDATE disposal_certificates SET verification_status = ? WHERE certificate_hash = ?',
        ['VERIFIED', targetHash]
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

exports.downloadPdfCertificate = async (req, res) => {
  try {
    const { id } = req.params; // certificateId or certificateNumber or disposalId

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

    // Generate QR code data URL for inclusion
    const qrPayload = JSON.stringify({
      certNum: cert.certificate_number,
      deviceId: cert.device_id,
      hash: cert.certificate_hash,
      tx: cert.on_chain_tx_hash,
    });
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
