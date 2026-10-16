const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

const { authGoogle } = require('./controllers/userController');
const { notFoundMiddleware, errorMiddleware } = require('./middleware/error.middleware');

const usersRoute = require('./routes/usersRoute');
const authRoute = require('./../src/routes/authRoute');
const gdprRoute = require('./../src/routes/gdprRoute')
const notificationRoute = require('./routes/notificationRoute');

const app = express();

// 1. parsers
app.use(express.json());
app.use(cookieParser(process.env.COOKIE_SECRET));

// 2. logging and security
if (process.env.NODE_ENV === 'development')
    app.use(morgan('dev'));
app.use(helmet());
// later to add the froentend credentials
app.use(cors());

// 3. passport (temporary, Section 6 moves this to googleStrategy.js)
app.use(passport.initialize());
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "http://localhost:3000/api/users/auth/google/callback",
    passReqToCallback: true
},
function (request, accessToken, refreshToken, profile, done) {
    authGoogle(request, accessToken, refreshToken, profile, done);
}));

// 4. routes (all mounts go here, above the not-found handler)
app.use('/api/users', usersRoute);
app.use('/api/auth', authRoute);
app.use('/api/notifications', notificationRoute);
app.use('/api/gdpr', gdprRoute);

// 5. not found, then errors last
app.use(notFoundMiddleware);
app.use(errorMiddleware);

module.exports = app;