const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const {deleteExpiredTokens} = require('./services/authService');

const app = require('./app');
const prisma = require('./db');

const PORT = process.env.PORT || 3000;

// setting a daily interval to delete expired tokens
const ONE_DAY = 24 * 60 * 60 * 1000;
setInterval(deleteExpiredTokens, ONE_DAY);

const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}...`);
});

async function shutdown() {
    server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
    });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);