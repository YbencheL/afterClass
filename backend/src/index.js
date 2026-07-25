const dotenv = require('dotenv');
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');

dotenv.config( {path: './../.env'} );

const app = express();

app.use(cors({ origin: 'https://localhost', credentials: true}));
app.use(express.json());
app.use(cookieParser(process.env.COOKIE_SECRET));

const server = app.listen(process.env.PORT || 3000, () => {
    console.log(`Server running on port ${process.env.PORT}`);
})
