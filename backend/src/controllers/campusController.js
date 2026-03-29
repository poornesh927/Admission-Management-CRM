const Campus = require('../models/Campus');

const getAll = async (req, res, next) => {
  try {
    const filter = req.query.institution ? { institution: req.query.institution } : {};
    const campuses = await Campus.find(filter).populate('institution', 'name code').sort({ createdAt: -1 });
    res.json(campuses);
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const campus = await Campus.findById(req.params.id).populate('institution', 'name code');
    if (!campus) return res.status(404).json({ message: 'Campus not found' });
    res.json(campus);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const campus = await Campus.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json(campus);
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const campus = await Campus.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!campus) return res.status(404).json({ message: 'Campus not found' });
    res.json(campus);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    const campus = await Campus.findByIdAndDelete(req.params.id);
    if (!campus) return res.status(404).json({ message: 'Campus not found' });
    res.json({ message: 'Campus deleted' });
  } catch (err) { next(err); }
};

module.exports = { getAll, getOne, create, update, remove };
