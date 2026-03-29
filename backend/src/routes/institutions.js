const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/institutionController');
const { protect, roleGuard } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getOne);
router.post('/', roleGuard('admin'), ctrl.create);
router.put('/:id', roleGuard('admin'), ctrl.update);
router.delete('/:id', roleGuard('admin'), ctrl.remove);

module.exports = router;
