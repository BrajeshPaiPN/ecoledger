const db = require('../database/dbAdapter');
const crypto = require('crypto');

class LifecycleService {
  constructor() {
    this.allowedTransitions = {
      REGISTERED: ['COLLECTED', 'INSPECTED'],
      COLLECTED: ['INSPECTED'],
      INSPECTED: ['UNDER_REPAIR', 'REPAIRED', 'READY_FOR_DISPOSAL', 'DONATED', 'SPECIAL_DISPOSAL'],
      UNDER_REPAIR: ['REPAIRED', 'READY_FOR_DISPOSAL'],
      REPAIRED: ['COLLECTED', 'READY_FOR_DISPOSAL', 'DONATED'],
      READY_FOR_DISPOSAL: ['RECYCLED', 'SPECIAL_DISPOSAL'],
      DONATED: [], // Terminal
      RECYCLED: [], // Terminal
      SPECIAL_DISPOSAL: [], // Terminal
    };
  }

  isValidTransition(fromStatus, toStatus) {
    if (fromStatus === toStatus) return true;
    const allowed = this.allowedTransitions[fromStatus];
    return Array.isArray(allowed) && allowed.includes(toStatus);
  }

  async transitionDeviceStatus({
    deviceId,
    toStatus,
    eventType,
    performedBy,
    details = '',
    user = null,
  }) {
    // 1. Get current device state
    const [rows] = await db.query('SELECT current_status FROM devices WHERE device_id = ?', [deviceId]);
    if (!rows || rows.length === 0) {
      throw new Error(`Device '${deviceId}' not found in registry.`);
    }

    const fromStatus = rows[0].current_status;

    // 2. Validate transition
    if (!this.isValidTransition(fromStatus, toStatus)) {
      throw new Error(`Invalid lifecycle transition from '${fromStatus}' to '${toStatus}'. Direct transition not permitted by institutional governance.`);
    }

    // 3. Update device status
    await db.query('UPDATE devices SET current_status = ? WHERE device_id = ?', [toStatus, deviceId]);

    // 4. Create immutable lifecycle event in relational store
    const eventId = 'EVT-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    const metadataString = `${eventId}|${deviceId}|${eventType}|${fromStatus}|${toStatus}|${Date.now()}`;
    const metadataHash = crypto.createHash('sha256').update(metadataString).digest('hex');

    await db.query(
      'INSERT INTO lifecycle_events (event_id, device_id, event_type, from_status, to_status, performed_by, details, metadata_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [eventId, deviceId, eventType, fromStatus, toStatus, performedBy || 'SYSTEM', details, metadataHash]
    );

    // 5. Append to MongoDB flexible audit trail
    await db.saveAuditDoc({
      eventId,
      deviceId,
      eventType,
      actor: user ? {
        userId: user.user_id,
        username: user.username,
        role: user.role,
        ipAddress: '127.0.0.1',
      } : {
        userId: 'SYSTEM',
        username: performedBy || 'system',
        role: 'SYSTEM',
      },
      action: `Status change: ${fromStatus} -> ${toStatus}`,
      stateTransition: { fromStatus, toStatus },
      payloadSnapshot: { details, metadataHash },
      cryptographicHash: metadataHash,
      blockchainSyncStatus: toStatus === 'RECYCLED' || toStatus === 'SPECIAL_DISPOSAL' ? 'ANCHORED' : 'NOT_REQUIRED',
    });

    return {
      eventId,
      deviceId,
      fromStatus,
      toStatus,
      metadataHash,
      timestamp: new Date().toISOString(),
    };
  }
}

module.exports = new LifecycleService();
