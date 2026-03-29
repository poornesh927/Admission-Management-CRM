const mongoose = require('mongoose');

const quotaSchema = new mongoose.Schema({
  quotaType: { type: String, enum: ['KCET', 'COMEDK', 'Management'], required: true },
  totalSeats: { type: Number, required: true, min: 0 },
  filledSeats: { type: Number, default: 0, min: 0 },
});

const programSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    courseType: { type: String, enum: ['UG', 'PG'], required: true },
    entryType: { type: String, enum: ['Regular', 'Lateral'], required: true },
    admissionMode: { type: String, enum: ['Government', 'Management', 'Both'], default: 'Both' },
    totalIntake: { type: Number, required: true, min: 1 },
    academicYear: { type: String, required: true },
    quotas: [quotaSchema],
    supernumerarySeats: {
      total: { type: Number, default: 0 },
      filled: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

// Pre-save validation: sum of quota seats must equal totalIntake
programSchema.pre('save', function (next) {
  if (this.quotas && this.quotas.length > 0) {
    const quotaSum = this.quotas.reduce((sum, q) => sum + q.totalSeats, 0);
    if (quotaSum !== this.totalIntake) {
      return next(
        new Error(
          `Quota seats sum (${quotaSum}) must equal total intake (${this.totalIntake})`
        )
      );
    }
  }
  next();
});

module.exports = mongoose.model('Program', programSchema);
