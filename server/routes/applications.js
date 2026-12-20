const express = require('express');
const validateObjectId = require('../middleware/validateObjectId');
const controller = require('../controllers/applicationController');

const router = express.Router();

// Express 5 passes errors thrown in async handlers to the error handler,
// so the controllers can simply "throw".

router.get('/', controller.listApplications);
router.get('/stats', controller.getStats); // must come before "/:id"
router.post('/', controller.createApplication);

router.get('/:id', validateObjectId, controller.getApplication);
router.put('/:id', validateObjectId, controller.updateApplication);
router.delete('/:id', validateObjectId, controller.deleteApplication);
router.patch('/:id/status', validateObjectId, controller.updateStatus);

module.exports = router;
