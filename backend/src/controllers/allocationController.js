const mongoose = require('mongoose');
const Applicant = require('../models/Applicant');
const Program = require('../models/Program');
const { checkSeatAvailability } = require('../utils/seatChecker');
const { generateAdmissionNumber } = require('../utils/admissionNumber');

// POST /api/allocation/check
const check = async (req, res, next) => {
  try {
    const { programId, quotaType } = req.body;
    if (!programId || !quotaType) {
      return res.status(400).json({ message: 'programId and quotaType are required' });
    }

    const result = await checkSeatAvailability(programId, quotaType);
    const program = await Program.findById(programId).select('name code academicYear');

    res.json({
      program: { id: program._id, name: program.name, code: program.code, academicYear: program.academicYear },
      quotaType,
      totalSeats: result.totalSeats,
      filledSeats: result.filledSeats,
      remaining: result.remaining,
      available: result.available,
    });
  } catch (err) { next(err); }
};

// POST /api/allocation/allocate
const allocate = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { applicantId } = req.body;
    if (!applicantId) return res.status(400).json({ message: 'applicantId is required' });

    const applicant = await Applicant.findById(applicantId).session(session);
    if (!applicant) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Applicant not found' });
    }

    if (applicant.admissionStatus !== 'Applied') {
      await session.abortTransaction();
      return res.status(409).json({ message: `Applicant is already in '${applicant.admissionStatus}' status` });
    }

    // Check seat availability
    const { available, remaining } = await checkSeatAvailability(applicant.program, applicant.quotaType);
    if (!available) {
      await session.abortTransaction();
      return res.status(409).json({ message: `Quota '${applicant.quotaType}' is full. No seats remaining.` });
    }

    // Update applicant status
    applicant.admissionStatus = 'Allocated';
    await applicant.save({ session });

    await session.commitTransaction();
    res.json({
      message: 'Seat allocated successfully',
      applicant: { id: applicant._id, admissionStatus: applicant.admissionStatus },
      remaining: remaining - 1,
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

// POST /api/allocation/confirm
const confirm = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { applicantId } = req.body;
    if (!applicantId) return res.status(400).json({ message: 'applicantId is required' });

    const applicant = await Applicant.findById(applicantId).session(session);
    if (!applicant) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Applicant not found' });
    }

    if (applicant.admissionStatus !== 'Allocated') {
      await session.abortTransaction();
      return res.status(409).json({ message: 'Applicant must be in Allocated status to confirm' });
    }

    if (applicant.feeStatus !== 'Paid') {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Fee must be paid before confirming admission' });
    }

    if (applicant.admissionNumber) {
      await session.abortTransaction();
      return res.status(409).json({ message: 'Admission already confirmed', admissionNumber: applicant.admissionNumber });
    }

    // Generate admission number
    const admissionNumber = await generateAdmissionNumber(applicantId, session);

    // Atomically update applicant + increment filledSeats
    const updatedApplicant = await Applicant.findByIdAndUpdate(
      applicantId,
      { admissionStatus: 'Confirmed', admissionNumber },
      { new: true, session }
    );

    // Atomic seat increment
    await Program.updateOne(
      { _id: applicant.program, 'quotas.quotaType': applicant.quotaType },
      { $inc: { 'quotas.$.filledSeats': 1 } },
      { session }
    );

    await session.commitTransaction();
    res.json({
      message: 'Admission confirmed successfully',
      admissionNumber,
      applicant: {
        id: updatedApplicant._id,
        admissionStatus: updatedApplicant.admissionStatus,
        admissionNumber: updatedApplicant.admissionNumber,
      },
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

// POST /api/allocation/reject
const reject = async (req, res, next) => {
  try {
    const { applicantId } = req.body;
    const applicant = await Applicant.findById(applicantId);
    if (!applicant) return res.status(404).json({ message: 'Applicant not found' });

    applicant.admissionStatus = 'Rejected';
    await applicant.save();
    res.json({ message: 'Applicant rejected', applicant });
  } catch (err) { next(err); }
};

module.exports = { check, allocate, confirm, reject };
