const mongoose = require('mongoose');

const ComponentCheckSchema = new mongoose.Schema({
  component: { type: String, required: true },
  status: {
    type: String,
    enum: ['OPERATIONAL', 'DEGRADED', 'DEFECTIVE', 'MISSING', 'DAMAGED'],
    required: true,
  },
  notes: { type: String, default: '' },
}, { _id: false });

const InspectionDocSchema = new mongoose.Schema({
  deviceId: { type: String, required: true, index: true },
  inspectionId: { type: String, required: true, index: true, unique: true },
  hardwareSpecs: {
    cpu: { type: String, default: 'N/A' },
    ram: { type: String, default: 'N/A' },
    storage: { type: String, default: 'N/A' },
    batterySpecs: { type: String, default: 'N/A' },
    screenCondition: { type: String, default: 'N/A' },
    portIntegrity: { type: String, default: 'Normal' },
  },
  componentChecklist: [ComponentCheckSchema],
  hazardousMaterials: {
    containsLithium: { type: Boolean, default: false },
    containsMercury: { type: Boolean, default: false },
    containsLead: { type: Boolean, default: false },
    batterySwollen: { type: Boolean, default: false },
    leakageDetected: { type: Boolean, default: false },
    radiationOrHeavyMetals: { type: Boolean, default: false },
  },
  diagnostics: {
    batteryWearPct: { type: Number, default: 0 },
    thermalThrottling: { type: Boolean, default: false },
    errorCodes: [{ type: String }],
    powerDrawWatts: { type: Number, default: 0 },
  },
  photos: [
    {
      url: { type: String },
      caption: { type: String },
      timestamp: { type: Date, default: Date.now },
    },
  ],
  technicianObservations: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('InspectionDoc', InspectionDocSchema);
