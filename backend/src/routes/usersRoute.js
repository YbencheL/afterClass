import express from 'express';
import { requireAuth } from './../middleware/auth.middleware.js';
import {
        generate2Fa,
        verifyQrcode,
        verify2Fa,
        disable2Fa,
        findingUser,
} from '../controllers/userController.js';

const router = express.Router();

router.get('/ping', (req, res) => {
    res.status(200).json({
        status: 'success',
        ok: true
    });
});

router.get('/2fa/setup', requireAuth, generate2Fa);

router.post('/2fa/verify', requireAuth, verifyQrcode);

router.post('/2fa/validate', verify2Fa);

router.post('/2fa/disable', requireAuth, disable2Fa);

router.get('/:username', requireAuth, findingUser);

export default router;