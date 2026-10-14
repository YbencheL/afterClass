const prisma = require('../db');

const runTransaction = async function(fn) {
    return await prisma.$transaction(async (tx) => {
        return await fn(tx);
  });
}

const lockRow = async function(tx, table, id) {
    const allowedTables = ['users', 'events', 'applications', 'rooms'];
    
    if (!allowedTables.includes(table)) {
        throw new Error(`Unsafe table name injection attempt: ${table}`);
    }

    await tx.$queryRawUnsafe(
        `SELECT * FROM ${table} WHERE id = $1 FOR UPDATE`,
        id
    );
}

module.exports = {runTransaction, lockRow}