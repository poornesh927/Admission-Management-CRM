const Department = require('../models/Department');

const getAll = async (req, res, next) => {
  try {
    const filter = req.query.campus ? { campus: req.query.campus } : {};
    const departments = await Department.find(filter)
      .populate({ path: 'campus', populate: { path: 'institution', select: 'name code' } })
      .sort({ createdAt: -1 });
    res.json(departments);
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const dept = await Department.findById(req.params.id)
      .populate({ path: 'campus', populate: { path: 'institution', select: 'name code' } });
    if (!dept) return res.status(404).json({ message: 'Department not found' });
    res.json(dept);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const dept = await Department.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json(dept);
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const dept = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!dept) return res.status(404).json({ message: 'Department not found' });
    res.json(dept);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    const dept = await Department.findByIdAndDelete(req.params.id);
    if (!dept) return res.status(404).json({ message: 'Department not found' });
    res.json({ message: 'Department deleted' });
  } catch (err) { next(err); }
};

module.exports = { getAll, getOne, create, update, remove };
