import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { dataExportController } from "../controllers/dataController.js";
import { param, query } from "express-validator";
import validate from "../middleware/validate.middleware.js";

const router = express.Router();

const exportRule = [
    param('dataset')
        .isIn(['users', 'events', 'ratings', 'rooms']).withMessage('Invalid dataset'),
    query('format')
        .optional()
        .isIn(['json', 'csv']).withMessage('Invalid format'),
];

router.get('/export/:dataset', requireAuth, exportRule, validate, dataExportController);

export default router;