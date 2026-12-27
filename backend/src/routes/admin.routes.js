const { Router } = require('express');
const validate = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const ctrl = require('../controllers/admin.controller');

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/stats', ctrl.stats);
router.get('/bookings', validate(ctrl.bookingsQuery, 'query'), ctrl.listBookings);
router.get('/users', ctrl.listUsers);

module.exports = router;
