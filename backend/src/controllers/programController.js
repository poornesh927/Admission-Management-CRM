const Program = require('../models/Program');

const getAll = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.department) filter.department = req.query.department;
    if (req.query.courseType) filter.courseType = req.query.courseType;
    if (req.query.academicYear) filter.academicYear = req.query.academicYear;

    const programs = await Program.find(filter)
      .populate({
        path: 'department',
        populate: { path: 'campus', populate: { path: 'institution', select: 'name code' } },
      })
      .sort({ createdAt: -1 });
    res.json(programs);
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const program = await Program.findById(req.params.id).populate({
      path: 'department',
      populate: { path: 'campus', populate: { path: 'institution', select: 'name code' } },
    });
    if (!program) return res.status(404).json({ message: 'Program not found' });
    res.json(program);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const program = new Program(req.body);
    await program.save(); // triggers pre-save quota validation
    res.status(201).json(program);
  } catch (err) {
    if (err.message && err.message.includes('Quota seats sum')) {
      return res.status(400).json({ message: err.message });
    }
    next(err);
  }
};

const update = async (req, res, next) => {
  try {
    // Use findById + save to trigger pre-save hooks
    const program = await Program.findById(req.params.id);
    if (!program) return res.status(404).json({ message: 'Program not found' });

    Object.assign(program, req.body);
    await program.save();
    res.json(program);
  } catch (err) {
    if (err.message && err.message.includes('Quota seats sum')) {
      return res.status(400).json({ message: err.message });
    }
    next(err);
  }
};

const remove = async (req, res, next) => {
  try {
    const program = await Program.findByIdAndDelete(req.params.id);
    if (!program) return res.status(404).json({ message: 'Program not found' });
    res.json({ message: 'Program deleted' });
  } catch (err) { next(err); }
};

module.exports = { getAll, getOne, create, update, remove };
