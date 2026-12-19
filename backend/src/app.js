import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';

import { authGoogle } from './controllers/authController.js';
import { notFoundMiddleware, errorMiddleware } from './middleware/error.middleware.js';

import usersRoute from './routes/usersRoute.js';
import authRoute from './../src/routes/authRoute.js';
import gdprRoute from './../src/routes/gdprRoute.js';
import notificationRoute from './routes/notificationRoute.js';
import friendsRoute from './routes/friendsRoute.js';
import adminRoute from './routes/adminRoute.js';
//
import eventsRoute from './routes/eventsRoute.js';
import applicationsRoute from './routes/applicationsRoute.js';
import roomsRoute from './routes/roomsRoute.js';
import uploadsRoute from './routes/uploadsRoute.js';
import ratingsRoute from './routes/ratingsRoute.js';
import memoriesRoute from './routes/memoriesRoute.js';
import {
    eventFeaturesRouter,
    dmRouter,
    pollsRouter,
    reportsRouter,
    adminReportsRouter,
} from './routes/featuresRoute.js';

const app = express();
app.set('trust proxy', 1);

const getFrontendOrigin = () => {
    if (!process.env.FRONTEND_URL) return undefined;
    try {
        return new URL(process.env.FRONTEND_URL).origin;
    } catch {
        return process.env.FRONTEND_URL;
    }
};

app.use(express.json());
app.use(cookieParser(process.env.COOKIE_SECRET));

if (process.env.NODE_ENV === 'development')
    app.use(morgan('dev'));
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: getFrontendOrigin(), credentials: true }));

app.use(passport.initialize());
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(new GoogleStrategy({
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL,
        passReqToCallback: true
    },
    function (request, accessToken, refreshToken, profile, done) {
        authGoogle(request, accessToken, refreshToken, profile, done);
    }));
}

app.use('/api/users', usersRoute);
app.use('/api/auth', authRoute);
app.use('/api/notifications', notificationRoute);
app.use('/api/gdpr', gdprRoute);
app.use('/api/friends', friendsRoute);
app.use('/api/admin', adminRoute);
app.use('/api/admin/reports', adminReportsRouter);
//
app.use('/api/events', eventFeaturesRouter);
app.use('/api/events', eventsRoute);
app.use('/api/events', applicationsRoute);
app.use('/api/applications', applicationsRoute);
app.use('/api/rooms', roomsRoute);
app.use('/api', pollsRouter);
app.use('/api/dm', dmRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/uploads', uploadsRoute);
app.use('/api/events', ratingsRoute);
app.use('/api/memories', memoriesRoute);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;