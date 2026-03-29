const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/applicantController');
const { protect, roleGuard } = require('../middleware/auth');

router.use(protect);
router.post('/', roleGuard('admin', 'officer'), ctrl.create);
router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getOne);
router.patch('/:id/docs', roleGuard('admin', 'officer'), ctrl.updateDocs);
router.patch('/:id/fee', roleGuard('admin', 'officer'), ctrl.updateFee);

module.exports = router;
