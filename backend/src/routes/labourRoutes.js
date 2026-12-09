const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadIdentityDoc } = require('../middleware/upload');
const labourController = require('../controllers/labourController');

const router = express.Router();

router.get('/search', labourController.searchNearbyLabourers);
router.get('/:labourId', labourController.getLabourPublicProfile);
router.put('/profile', authenticate, authorize('labour'), labourController.upsertLabourProfile);
router.post(
  '/identity',
  authenticate,
  authorize('labour'),
  uploadIdentityDoc.single('document'),
  labourController.submitIdentityDocument
);
router.patch('/availability', authenticate, authorize('labour'), labourController.toggleAvailability);

module.exports = router;
