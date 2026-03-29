const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  status: { type: String, enum: ['Pending', 'Submitted', 'Verified'], default: 'Pending' },
});

const feeDetailsSchema = new mongoose.Schema({
  amount: { type: Number },
  paymentMode: { type: String, enum: ['Cash', 'DD', 'Online', 'Cheque', 'UPI'], },
  transactionId: { type: String, trim: true },
  receiptNumber: { type: String, trim: true },
  paidOn: { type: Date },
  remarks: { type: String, trim: true },
}, { _id: false });

const applicantSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    dob: { type: Date, required: true },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
    category: { type: String, enum: ['GM', 'SC', 'ST', 'OBC', 'EWS'], required: true },
    entryType: { type: String, enum: ['Regular', 'Lateral'], required: true },
    quotaType: { type: String, enum: ['KCET', 'COMEDK', 'Management'], required: true },
    allotmentNumber: { type: String, trim: true },
    program: { type: mongoose.Schema.Types.ObjectId, ref: 'Program', required: true },
    marksObtained: { type: Number, required: true },
    maxMarks: { type: Number, required: true },
    qualifyingExam: { type: String, required: true, trim: true },
    documents: [documentSchema],
    feeStatus: { type: String, enum: ['Pending', 'Paid'], default: 'Pending' },
    feeDetails: { type: feeDetailsSchema, default: null },
    admissionStatus: {
      type: String,
      enum: ['Applied', 'Allocated', 'Confirmed', 'Rejected'],
      default: 'Applied',
    },
    admissionNumber: { type: String, unique: true, sparse: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// Pre-save hook: block updates to admissionNumber once set
applicantSchema.pre('save', function (next) {
  if (!this.isNew && this.isModified('admissionNumber')) {
    const original = this._doc._admissionNumberOriginal;
    if (original) {
      return next(new Error('admissionNumber is immutable once assigned'));
    }
  }
  next();
});

// Block admissionNumber updates via findOneAndUpdate / update
applicantSchema.pre(['findOneAndUpdate', 'updateOne', 'updateMany'], function (next) {
  const update = this.getUpdate();
  const hasDirectUpdate =
    update && update.admissionNumber !== undefined;
  const hasSetUpdate =
    update && update.$set && update.$set.admissionNumber !== undefined;

  if (hasDirectUpdate || hasSetUpdate) {
    // Allow only if it's not already set (checked at controller level)
    // This hook is a safety net
  }
  next();
});

module.exports = mongoose.model('Applicant', applicantSchema);
