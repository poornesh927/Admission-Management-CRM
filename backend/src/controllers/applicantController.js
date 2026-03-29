const Applicant = require('../models/Applicant');

const DEFAULT_DOCS = [
  'SSLC / 10th Marksheet',
  'PUC / 12th Marksheet',
  'Transfer Certificate',
  'Migration Certificate',
  'Community / Caste Certificate',
  'Income Certificate',
  'Allotment Letter (Govt)',
  'Passport Size Photographs',
];

// POST /api/applicants
const create = async (req, res, next) => {
  try {
    const documents = DEFAULT_DOCS.map((name) => ({ name, status: 'Pending' }));
    const applicant = await Applicant.create({
      ...req.body,
      documents,
      createdBy: req.user._id,
    });
    res.status(201).json(applicant);
  } catch (err) { next(err); }
};

// GET /api/applicants
const getAll = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.quotaType) filter.quotaType = req.query.quotaType;
    if (req.query.admissionStatus) filter.admissionStatus = req.query.admissionStatus;
    if (req.query.program) filter.program = req.query.program;
    if (req.query.feeStatus) filter.feeStatus = req.query.feeStatus;

    // Search by name or email
    if (req.query.search) {
      const regex = new RegExp(req.query.search, 'i');
      filter.$or = [{ firstName: regex }, { lastName: regex }, { email: regex }];
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [applicants, total] = await Promise.all([
      Applicant.find(filter)
        .populate('program', 'name code courseType')
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Applicant.countDocuments(filter),
    ]);

    res.json({ applicants, total, page, pages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
};

// GET /api/applicants/:id
const getOne = async (req, res, next) => {
  try {
    const applicant = await Applicant.findById(req.params.id)
      .populate({
        path: 'program',
        populate: {
          path: 'department',
          populate: { path: 'campus', populate: { path: 'institution', select: 'name code' } },
        },
      })
      .populate('createdBy', 'name email');
    if (!applicant) return res.status(404).json({ message: 'Applicant not found' });
    res.json(applicant);
  } catch (err) { next(err); }
};

// PATCH /api/applicants/:id/docs
const updateDocs = async (req, res, next) => {
  try {
    const applicant = await Applicant.findById(req.params.id);
    if (!applicant) return res.status(404).json({ message: 'Applicant not found' });

    const { docId, status } = req.body;
    const doc = applicant.documents.id(docId);
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    doc.status = status;
    await applicant.save();
    res.json(applicant);
  } catch (err) { next(err); }
};

// PATCH /api/applicants/:id/fee
const updateFee = async (req, res, next) => {
  try {
    const { feeStatus, feeDetails } = req.body;
    const update = { feeStatus };
    if (feeStatus === 'Paid' && feeDetails) {
      update.feeDetails = { ...feeDetails, paidOn: feeDetails.paidOn || new Date() };
    }
    if (feeStatus === 'Pending') {
      update.feeDetails = null;
    }
    const applicant = await Applicant.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true, runValidators: true }
    );
    if (!applicant) return res.status(404).json({ message: 'Applicant not found' });
    res.json(applicant);
  } catch (err) { next(err); }
};

module.exports = { create, getAll, getOne, updateDocs, updateFee };
