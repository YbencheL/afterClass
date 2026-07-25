const dotenv = require('dotenv');
const express = require('express');

dotenv.config( {path: './../.env'} );

const app = express();

app.use(express.json());

const server = app.listen(process.env.PORT || 3000, () => {
    console.log(`Server running on port ${process.env.PORT}`);
})
