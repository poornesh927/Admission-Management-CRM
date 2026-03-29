const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/allocationController');
const { protect, roleGuard } = require('../middleware/auth');

router.use(protect, roleGuard('admin', 'officer'));
router.post('/check', ctrl.check);
router.post('/allocate', ctrl.allocate);
router.post('/confirm', ctrl.confirm);
router.post('/reject', ctrl.reject);

module.exports = router;
