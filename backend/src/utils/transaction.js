import prisma from '../db.js';

const isRetryableTransactionError = (error) => {
    if (error?.code === 'P2034') return true;

    if (error?.code === 'P2010') {
        const message = String(error.message ?? '');
        return message.includes('40P01') || message.includes('40001');
    }

    return false;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const runTransaction = async function (fn) {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            return await prisma.$transaction(async (tx) => fn(tx));
        } catch (error) {
            if (!isRetryableTransactionError(error) || attempt === maxAttempts) {
                throw error;
            }
            await sleep(25 * attempt);
        }
    }
};

const lockRow = async function(tx, table, id) {
    const allowedTables = ['users', 'events', 'applications', 'rooms'];
    
    if (!allowedTables.includes(table)) {
        throw new Error(`Unsafe table name: ${table}`);
    }

    await tx.$queryRawUnsafe(
        `SELECT id FROM ${table} WHERE id = $1 FOR NO KEY UPDATE`,
        id
    );
}

export {runTransaction, lockRow}