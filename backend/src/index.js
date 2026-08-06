const dotenv = require('dotenv');
dotenv.config( {path: `${__dirname}/../../.env`} );

const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const cookie_parser = require('cookie-parser');
const passport = require('passport');
const {authGoogle} = require('./controllers/userController');
var GoogleStrategy = require( 'passport-google-oauth2' ).Strategy;


// requiring routes
const usersRoute = require('./routes/usersRoute');
const productsRoute = require('./routes/productsRoute');
const usersStatusRoute = require('./routes/usersStatusRoute');
const productsStatusRoute = require('./routes/productsStatusRoute');
const purchasesRoute = require('./routes/purchasesRoute');
const purchasesStatusRoute = require('./routes/purchasesStatusRoute');
const reviewsRoute = require('./routes/reviewsRoute');
const followRoute = require('./routes/followRoute');
const conversationsRoute = require('./routes/conversationsRoute');
const messagesRoute = require('./routes/messagesRoute');
const notificationsRoute = require('./routes/notificationsRoute');

const app = express();

// middelwares
app.use(express.json());
if (process.env.NODE_ENV == "development")
    app.use(morgan('dev'));
app.use(cookie_parser());
app.use(cors());
passport.use(new GoogleStrategy({
    clientID:     process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "http://localhost:3000/api/users/auth/google/callback",
    passReqToCallback   : true
  },
  function(request, accessToken, refreshToken, profile, done) {
    authGoogle(request, accessToken, refreshToken, profile, done);
  }
));

// routes
app.use('/api/users', usersRoute);
app.use('/api/products', productsRoute);
app.use('/api/usersStatus', usersStatusRoute);
app.use('/api/productsStatus', productsStatusRoute);
app.use('/api/purchases', purchasesRoute);
app.use('/api/purchasesStatus', purchasesStatusRoute);
app.use('/api/reviews', reviewsRoute);
app.use('/api/follow', followRoute);
app.use('/api/conversations', conversationsRoute);
app.use('/api/messages', messagesRoute);
app.use('/api/notifications', notificationsRoute);

const server = app.listen(process.env.PORT || 3000, () => {
    console.log(`Server running on port ${process.env.PORT}...`);
})