const mongoose = require('mongoose');

const AuditDocSchema = new mongoose.Schema({
  eventId: { type: String, required: true, index: true },
  deviceId: { type: String, required: true, index: true },
  eventType: { type: String, required: true },
  actor: {
    userId: { type: String, default: 'SYSTEM' },
    username: { type: String, default: 'system' },
    role: { type: String, default: 'SYSTEM' },
    ipAddress: { type: String, default: '127.0.0.1' },
  },
  action: { type: String, required: true },
  stateTransition: {
    fromStatus: { type: String, default: '' },
    toStatus: { type: String, default: '' },
  },
  payloadSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
  cryptographicHash: { type: String, default: '' },
  blockchainSyncStatus: {
    type: String,
    enum: ['NOT_REQUIRED', 'PENDING', 'ANCHORED', 'FAILED'],
    default: 'NOT_REQUIRED',
  },
  timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model('AuditDoc', AuditDocSchema);
