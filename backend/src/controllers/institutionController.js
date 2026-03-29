const Institution = require('../models/Institution');

const getAll = async (req, res, next) => {
  try {
    const institutions = await Institution.find().sort({ createdAt: -1 });
    res.json(institutions);
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const institution = await Institution.findById(req.params.id);
    if (!institution) return res.status(404).json({ message: 'Institution not found' });
    res.json(institution);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const institution = await Institution.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json(institution);
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const institution = await Institution.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!institution) return res.status(404).json({ message: 'Institution not found' });
    res.json(institution);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    const institution = await Institution.findByIdAndDelete(req.params.id);
    if (!institution) return res.status(404).json({ message: 'Institution not found' });
    res.json({ message: 'Institution deleted' });
  } catch (err) { next(err); }
};

module.exports = { getAll, getOne, create, update, remove };
