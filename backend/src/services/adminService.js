import bcrypt from 'bcrypt';
import prisma from '../db.js';
import { creatingTokens, generatePendingToken } from './jwtService.js';
import { SafeUser } from '../services/userService.js';
import clock from '../utils/clock.js';

const createAdmin = async (res) => {
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
        throw new Error('Admin email or password is not set in environment variables');
    }
    let user = await prisma.user.findUnique({
        where: {
            email: process.env.ADMIN_EMAIL
        }
    });
    if (!user) {
        const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
        user = await prisma.user.create({
            data: {
                username: 'admin',
                email: process.env.ADMIN_EMAIL,
                password_hash: hashedPassword,
                role: 'admin',
                display_name: 'Admin',
                created_at: clock()
            },
            select: {
                id: true,
                username: true,
                email: true,
                display_name: true,
                created_at: true,
                role: true
            }
        });
    }
    if (user.two_fa_enabled)
    {
        const pendToken = generatePendingToken(user.id);
        return res.status(200).json({ two_fa_enabled: true, pendingToken: pendToken });
    }
    await creatingTokens(user, prisma, res);
    res.status(200).json(SafeUser(user));
    return;
}

export default createAdmin;