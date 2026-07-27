const dotenv = require('dotenv');
const express = require('express');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

dotenv.config( {path: `${__dirname}/../../.env`} );

const app = express();

app.use(express.json());

const server = app.listen(process.env.PORT || 3000, () => {
    console.log(`Server running on port ${process.env.PORT}`);
})
