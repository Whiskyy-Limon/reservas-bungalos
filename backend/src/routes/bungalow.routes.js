const { Router } = require('express');
const validate = require('../middleware/validate');
const { requireAuth, requireRole, optionalAuth } = require('../middleware/auth');
const ctrl = require('../controllers/bungalow.controller');

const router = Router();
const adminOnly = [requireAuth, requireRole('admin')];

router.get('/', optionalAuth, validate(ctrl.listQuery, 'query'), ctrl.list);
router.get('/:id', optionalAuth, ctrl.getOne);
router.get('/:id/availability', validate(ctrl.availabilityQuery, 'query'), ctrl.availability);

router.post('/', adminOnly, validate(ctrl.bungalowSchema), ctrl.create);
router.put('/:id', adminOnly, validate(ctrl.bungalowUpdateSchema), ctrl.update);
router.delete('/:id', adminOnly, ctrl.remove);

module.exports = router;
