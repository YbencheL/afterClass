import './loadEnv.js';
import app from './app.js';
import prisma from './db.js';
import { deleteExpiredTokens } from './services/authService.js';

const PORT = process.env.PORT || 3000;

// setting a daily interval to delete expired tokens
const ONE_DAY = 24 * 60 * 60 * 1000;
const cleanup = async function() {
    try {
        await deleteExpiredTokens();
    } catch (error) {
        console.error('token cleanup failed:', error);
    }
};

cleanup();
setInterval(cleanup, ONE_DAY);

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