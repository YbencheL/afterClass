import express from 'express';
import { requireAuth } from './../middleware/auth.middleware.js';
import {
        callbackGoogle,
        generate2Fa,
        verifyQrcode,
        verify2Fa,
        disable2Fa,
        findingUser,
} from '../controllers/userController.js';
import { SafeUser } from './../services/userService.js';
import passport from 'passport';

const router = express.Router();

router.get('/ping', (req, res) => {
    res.status(200).json({
        status: 'success',
        ok: true
    });
});

router.get('/auth/google', 
    passport.authenticate('google', { scope: ['email', 'profile'] }),
    (req, res) => {
        res.status(200).json(SafeUser(req.user));
    }
);

router.get('/auth/google/callback',
    passport.authenticate('google', { session: false, failureRedirect: '/login' }),
    callbackGoogle
);

router.get('/2fa/setup', requireAuth, generate2Fa);

router.post('/2fa/verify', requireAuth, verifyQrcode);

router.post('/2fa/validate', verify2Fa);

router.post('/2fa/disable', requireAuth, disable2Fa);

router.get('/:username', findingUser);

export default router;