const db = require('../database/dbAdapter');
const certificateService = require('../services/certificateService');
const lifecycleService = require('../services/lifecycleService');

exports.listDisposals = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT d.*, dev.brand, dev.model, dev.serial_number, dev.current_status,
              dt.category, dp.dept_name,
              r.name as recycler_name, r.organization as recycler_org, r.license_number,
              c.certificate_id, c.certificate_number, c.verification_status, c.block_number, c.contract_address
       FROM disposals d
       JOIN devices dev ON d.device_id = dev.device_id
       JOIN device_types dt ON dev.type_id = dt.type_id
       JOIN departments dp ON dev.dept_id = dp.dept_id
       JOIN recyclers r ON d.recycler_id = r.recycler_id
       LEFT JOIN disposal_certificates c ON d.disposal_id = c.disposal_id
       ORDER BY d.disposal_date DESC`
    );
    res.json({ success: true, count: rows.length, disposals: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.createDisposalAndAnchor = async (req, res) => {
  try {
    const {
      device_id,
      recycler_id,
      method,
      disposal_date,
      remarks = '',
      target_status = 'RECYCLED', // or 'SPECIAL_DISPOSAL'
    } = req.body;

    if (!device_id || !recycler_id || !method) {
      return res.status(400).json({ success: false, error: 'Device ID, Recycler ID, and disposal method are required.' });
    }

    // 1. Generate certificate and anchor to Polygon testnet
    const certResult = await certificateService.generateAndAnchorCertificate({
      deviceId: device_id,
      recyclerId: recycler_id,
      method,
      disposalDate: disposal_date,
      remarks,
      user: req.user,
    });

    // 2. Transition device status to final terminal outcome
    const finalStatus = target_status === 'SPECIAL_DISPOSAL' ? 'SPECIAL_DISPOSAL' : 'RECYCLED';
    await lifecycleService.transitionDeviceStatus({
      deviceId: device_id,
      toStatus: finalStatus,
      eventType: 'DISPOSAL_CERTIFIED',
      performedBy: req.user ? req.user.full_name : 'Compliance Admin',
      details: `Disposal executed via ${certResult.canonicalPayload.recyclerName} (${method}). Certificate ${certResult.certificateNumber} anchored on Polygon testnet. Tx: ${certResult.blockchainReceipt.txHash}`,
      user: req.user,
    });

    res.status(201).json({
      success: true,
      message: `Disposal recorded and certificate anchored to Polygon testnet. Device status updated to ${finalStatus}.`,
      disposalId: certResult.disposalId,
      certificateId: certResult.certificateId,
      certificateNumber: certResult.certificateNumber,
      certificateHash: certResult.certificateHash,
      blockchainReceipt: certResult.blockchainReceipt,
      qrCodeDataUrl: certResult.qrCodeDataUrl,
    });
  } catch (err) {
    console.error('[disposalController.createDisposalAndAnchor]', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.getDisposalById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await db.query(
      `SELECT d.*, dev.brand, dev.model, dev.serial_number, dev.current_status,
              r.name as recycler_name, r.organization, r.license_number, r.contact_info,
              c.certificate_id, c.certificate_number, c.verification_status, c.block_number, c.contract_address, c.issued_at
       FROM disposals d
       JOIN devices dev ON d.device_id = dev.device_id
       JOIN recyclers r ON d.recycler_id = r.recycler_id
       LEFT JOIN disposal_certificates c ON d.disposal_id = c.disposal_id
       WHERE d.disposal_id = ?`,
      [id]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Disposal record not found.' });
    }

    res.json({ success: true, disposal: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
