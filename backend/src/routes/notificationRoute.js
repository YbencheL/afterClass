const express = require('express');
const notificationsController = require('./../controllers/notificationController');
const requireAuth = require('./../middleware/auth.middleware');

const router = express.Router();

router.get('/', requireAuth, notificationsController);

module.exports = router;
