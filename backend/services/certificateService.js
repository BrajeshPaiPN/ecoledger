const QRCode = require('qrcode');
const PDFDocument = require('pdfkit');
const db = require('../database/dbAdapter');
const blockchainService = require('./blockchainService');

class CertificateService {
  /**
   * Builds deterministic canonical certificate payload and SHA-256 hash.
   */
  async prepareCanonicalCertificate({
    deviceId,
    recyclerId,
    method,
    disposalDate,
    certificateNumberOverride = null,
  }) {
    const [devRows] = await db.query(
      `SELECT d.*, dt.category, dp.dept_name
       FROM devices d
       JOIN device_types dt ON d.type_id = dt.type_id
       JOIN departments dp ON d.dept_id = dp.dept_id
       WHERE d.device_id = ?`,
      [deviceId]
    );
    if (!devRows || devRows.length === 0) {
      throw new Error(`Device '${deviceId}' not found.`);
    }
    const device = devRows[0];

    const [recRows] = await db.query('SELECT * FROM recyclers WHERE recycler_id = ?', [recyclerId]);
    if (!recRows || recRows.length === 0) {
      throw new Error(`Authorized Recycler '${recyclerId}' not found.`);
    }
    const recycler = recRows[0];

    const effectiveDate = disposalDate || new Date().toISOString().split('T')[0];
    const certificateNumber =
      certificateNumberOverride ||
      `CERT-${new Date().getFullYear()}-${deviceId.replace('DEV-', '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    const canonicalPayload = {
      certificateNumber,
      deviceId: device.device_id,
      serialNumber: device.serial_number,
      brand: device.brand,
      model: device.model,
      category: device.category,
      department: device.dept_name,
      recyclerName: recycler.name,
      recyclerOrganization: recycler.organization,
      recyclerLicense: recycler.license_number,
      disposalMethod: method,
      disposalDate: effectiveDate,
      issuingAuthority: 'EcoLedger Institutional Compliance Board (E-Waste Rules 2022)',
    };

    const certificateHash = blockchainService.computeCertificateHash(canonicalPayload);

    return {
      device,
      recycler,
      certificateNumber,
      certificateHash,
      canonicalPayload,
    };
  }

  /**
   * Generates a disposal certificate, anchors (or verifies MetaMask) on-chain, and stores records.
   */
  async generateAndAnchorCertificate({
    deviceId,
    recyclerId,
    method,
    disposalDate,
    remarks,
    user,
    metamaskTxHash = null,
    certificateNumberOverride = null,
    certificateHashOverride = null,
  }) {
    const prepared = await this.prepareCanonicalCertificate({
      deviceId,
      recyclerId,
      method,
      disposalDate,
      certificateNumberOverride,
    });

    const { device, recycler, certificateNumber, canonicalPayload } = prepared;
    const certificateHash = certificateHashOverride || prepared.certificateHash;

    // Anchor on-chain or verify MetaMask transaction
    const blockchainReceipt = metamaskTxHash
      ? await blockchainService.verifyExternalTransaction({
          txHash: metamaskTxHash,
          deviceId: device.device_id,
          certificateHash,
        })
      : await blockchainService.anchorDisposalCertificate({
          deviceId: device.device_id,
          certificateNumber,
          certificateHash,
          recyclerId: recycler.recycler_id,
          disposalMethod: method,
        });

    const frontendBase = process.env.FRONTEND_URL || 'http://localhost:3000';
    const verificationPayload = `${frontendBase}/verify?cert=${encodeURIComponent(certificateNumber)}&device=${encodeURIComponent(device.device_id)}&hash=${encodeURIComponent(certificateHash)}`;
    const qrCodeDataUrl = await QRCode.toDataURL(verificationPayload, {
      errorCorrectionLevel: 'H',
      margin: 2,
      color: { dark: '#111827', light: '#FFFFFF' },
    });

    const disposalId = 'DSP-' + Date.now().toString().slice(-6);
    await db.query(
      `INSERT INTO disposals (disposal_id, device_id, recycler_id, method, disposal_date, certificate_hash, on_chain_tx_hash, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        disposalId,
        device.device_id,
        recycler.recycler_id,
        method,
        canonicalPayload.disposalDate,
        certificateHash,
        blockchainReceipt.txHash,
        remarks || 'Disposal executed under CPCB/KSPCB certified e-waste standards.',
      ]
    );

    const certificateId = 'CERT-' + Date.now().toString().slice(-6);
    await db.query(
      `INSERT INTO disposal_certificates
       (certificate_id, disposal_id, certificate_number, certificate_hash, on_chain_tx_hash, block_number, contract_address, verification_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        certificateId,
        disposalId,
        certificateNumber,
        certificateHash,
        blockchainReceipt.txHash,
        blockchainReceipt.blockNumber,
        blockchainReceipt.contractAddress,
        'ANCHORED',
      ]
    );

    return {
      certificateId,
      disposalId,
      certificateNumber,
      certificateHash,
      blockchainReceipt,
      qrCodeDataUrl,
      canonicalPayload,
    };
  }

  /**
   * Generates a PDF stream of the tamper-evident certificate.
   */
  generatePdfDocument(certificateData, res) {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });

    doc.pipe(res);

    doc.rect(40, 40, doc.page.width - 80, 70).fill('#0f2b48');

    doc.fillColor('#FFFFFF')
       .fontSize(18)
       .font('Helvetica-Bold')
       .text('ECOLEDGER INSTITUTIONAL E-WASTE DISPOSAL CERTIFICATE', 50, 52, { align: 'center' });
    doc.fontSize(10)
       .font('Helvetica')
       .text('Cryptographically Verified & Anchored on Polygon EVM Smart Contract', 50, 78, { align: 'center' });
    doc.text('Compliance: India E-Waste (Management) Rules, 2022 (CPCB/MoEFCC)', 50, 92, { align: 'center' });

    doc.moveDown(4);

    doc.fillColor('#1F2937');
    doc.fontSize(12).font('Helvetica-Bold').text(`Certificate Reference: ${certificateData.certificateNumber}`, 50, 130);
    doc.fontSize(10).font('Helvetica').text(`Issued Date: ${certificateData.disposalDate || new Date().toISOString().split('T')[0]}`, 50, 146);
    doc.text(`Status: ON-CHAIN VERIFIED & TAMPER-EVIDENT`, 50, 160);

    doc.strokeColor('#D1D5DB').lineWidth(1).moveTo(50, 180).lineTo(doc.page.width - 50, 180).stroke();

    doc.fontSize(13).font('Helvetica-Bold').fillColor('#111827').text('1. Registered Device Specifications', 50, 195);
    doc.fontSize(10).font('Helvetica').fillColor('#374151');
    doc.text(`Device ID: ${certificateData.deviceId}`, 60, 215);
    doc.text(`Serial Number: ${certificateData.serialNumber}`, 60, 230);
    doc.text(`Make & Model: ${certificateData.brand} ${certificateData.model}`, 60, 245);
    doc.text(`Device Category: ${certificateData.category}`, 60, 260);
    doc.text(`Originating Department: ${certificateData.department}`, 60, 275);

    doc.fontSize(13).font('Helvetica-Bold').fillColor('#111827').text('2. Authorized Disposal & Recycling Handover', 50, 305);
    doc.fontSize(10).font('Helvetica').fillColor('#374151');
    doc.text(`Recycler Facility: ${certificateData.recyclerName}`, 60, 325);
    doc.text(`Parent Organization: ${certificateData.recyclerOrganization}`, 60, 340);
    doc.text(`Regulatory License No: ${certificateData.recyclerLicense}`, 60, 355);
    doc.text(`Approved Disposal Method: ${certificateData.disposalMethod}`, 60, 370);

    doc.fontSize(13).font('Helvetica-Bold').fillColor('#111827').text('3. Polygon EVM Blockchain Audit Proof', 50, 400);
    doc.fontSize(9).font('Helvetica-Bold').fillColor('#047857');
    doc.text(`Network: ${certificateData.network || blockchainService.networkName} (Chain ID: ${certificateData.chainId || blockchainService.chainId})`, 60, 420);
    doc.fillColor('#374151').font('Courier');
    doc.text(`Certificate Hash: ${certificateData.certificateHash}`, 60, 435);
    doc.text(`On-Chain Tx Hash: ${certificateData.txHash || certificateData.on_chain_tx_hash || 'N/A'}`, 60, 450);
    doc.text(`Block Number: ${certificateData.blockNumber || 'N/A'}`, 60, 465);
    doc.text(`Smart Contract: ${certificateData.contractAddress || blockchainService.contractAddress}`, 60, 480);

    if (certificateData.qrCodeDataUrl) {
      const base64Data = certificateData.qrCodeDataUrl.replace(/^data:image\/png;base64,/, '');
      const qrBuffer = Buffer.from(base64Data, 'base64');
      doc.image(qrBuffer, doc.page.width - 170, 520, { width: 110 });
      doc.fontSize(8).font('Helvetica').text('Scan to Verify On-Chain', doc.page.width - 180, 640, { align: 'center', width: 130 });
    }

    doc.strokeColor('#E5E7EB').rect(50, 520, 320, 120).stroke();
    doc.fontSize(9).font('Helvetica-Bold').fillColor('#1F2937').text('Institutional & Recycler Attestation:', 60, 530);
    doc.fontSize(8).font('Helvetica').fillColor('#4B5563');
    doc.text('I hereby certify that the electronic equipment designated above has been', 60, 545);
    doc.text('transferred, demanufactured, and safely processed in compliance with the', 60, 557);
    doc.text('Ministry of Environment, Forest and Climate Change E-Waste Rules 2022.', 60, 569);
    doc.text('Authorized Signatory: ________________________', 60, 600);
    doc.text('Environmental Officer: _______________________', 60, 620);

    doc.fontSize(8).font('Helvetica').fillColor('#9CA3AF')
       .text('Generated by EcoLedger v1.0 — RV College of Engineering Department of Computer Science & Engineering', 50, doc.page.height - 40, { align: 'center' });

    doc.end();
  }
}

module.exports = new CertificateService();
