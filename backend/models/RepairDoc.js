const mongoose = require('mongoose');

const DiagnosticStepSchema = new mongoose.Schema({
  stepNumber: { type: Number, required: true },
  action: { type: String, required: true },
  observation: { type: String, required: true },
  passed: { type: Boolean, required: true },
}, { _id: false });

const ReplacedPartSchema = new mongoose.Schema({
  partName: { type: String, required: true },
  partNumber: { type: String, default: '' },
  supplier: { type: String, default: '' },
  unitCost: { type: Number, default: 0 },
  warrantyPeriodMonths: { type: Number, default: 0 },
}, { _id: false });

const RepairDocSchema = new mongoose.Schema({
  deviceId: { type: String, required: true, index: true },
  repairId: { type: String, required: true, index: true, unique: true },
  technicianId: { type: String, required: true },
  diagnosticSteps: [DiagnosticStepSchema],
  partsReplacedDetails: [ReplacedPartSchema],
  qualityAssuranceChecklist: [
    {
      testItem: { type: String, required: true },
      passed: { type: Boolean, required: true },
      testedBy: { type: String, default: '' },
    },
  ],
  benchTestDurationMinutes: { type: Number, default: 0 },
  postRepairThermalsCelsius: { type: Number, default: 0 },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('RepairDoc', RepairDocSchema);
