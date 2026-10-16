const express = require('express');
const {requireAuth} = require('./../middleware/auth.middleware');
const { exportController, deleteController } = require('./../controllers/gdprController');

const router = express.Router();

router.get('/export', requireAuth, exportController);

router.delete('/delete', requireAuth, deleteController);

module.exports = router;
