const { Router } = require('express');
const validate = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const ctrl = require('../controllers/booking.controller');

const router = Router();
router.use(requireAuth);

router.post('/', requireRole('cliente', 'admin'), validate(ctrl.createSchema), ctrl.create);
router.get('/mine', ctrl.mine);
router.get('/:id', ctrl.getOne);
router.post('/:id/pay', validate(ctrl.paySchema), ctrl.pay);
router.patch('/:id/cancel', ctrl.cancel);

module.exports = router;
