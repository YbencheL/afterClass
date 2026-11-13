import { runTransaction, lockRow } from "../utils/transaction.js";
import clock from '../utils/clock.js';
import AppError from '../utils/AppError.js';
import codes from '../utils/errorCodes.js';
import {locked, applied as notifyApplied } from './notifService.js';
import { create } from "qrcode";

export async function applyToEvent(eventId, userId) {
    return await runTransaction(async (tx) => {
        // lock the user first , then the event
        await lockRow(tx, 'users', userId);
        await lockRow(tx, 'events', eventId);

        const event = await tx.event.findUnique({
            where: {id: eventId},
            include: {
                room: { select: { id: true }}
            }
        });

        if (!event) {
            throw new AppError('You cannot apply to your own event', 403, codes.FORBIDDEN);
        }

        const now = clock();

        if (event.status !== 'open' || event.starts_at <= now) {
            throw new AppError('Application are closed', 409, codes.EVENT_NOT_OPEN);
        }

        if (!event.room) {
            throw new AppError('Event room not found', 409, codes.CONFLICT);
        }

        const existing = await tx.application.findUnique({
            where: {
                event_id_applicant_id: {
                    event_id: eventId,
                    applicant_id: userId
                }
            }
        });

        if (existing?.status === 'rejected') {
            throw new AppError('Your application was rejected', 409, codes.APPLICATION_REJECTED);
        }

        if (existing?.status === 'pending' || existing?.status === 'accepted') {
            throw new AppError('You already applied to this event', 409 , codes.ALREADY_APPLIED);
        }

        const activeApplication = await tx.application.findFirst({
            where: {
                applicant_id: userId,
                status: { in: ['pending', 'accepted'] },
                event: {
                    is: {
                        status: { in: ['open', 'locked'] },
                        ends_at: { gt: now}
                    }
                }
            },
            select: { id: true }
        });

        if (activeApplication) {
            throw new AppError('You already have an active application', 409, codes.ACTIVE_APPLICATION_EXISTS);
        }

        const overlappingEvent = await tx.event.findFirst({
            where: {
                creator_id: userId,
                status: { in: ['open', 'locked']},
                starts_at: {lt: event.ends_at},
                ends_at: {gt: event.starts_at}
            },
            select: { id: true }
        });

        if (overlappingEvent) {
            throw new AppError('Event overlaps your existing event', 409, codes.OVERLAP_EXISTS);
        }

        let application;

        if (existing?.status === 'withdrawn') {
            application = await tx.application.update({
                where: {id: existing.id },
                data: { status: 'pending' }
            });
        } else {
            application = await tx.application.create({
                data: {
                    event_id: eventId,
                    applicant_id: userId,
                    status: 'pending'
                }
            });
        }

        await tx.roomReadState.upsert({
            where: {
                room_id_user_id: {
                    room_id: event.room.id,
                    user_id: userId
                }
            },
            create: {
                room_id: event.room.id,
                user_id: userId
            },
            update: {}
        });

        await tx.message.create({
            data: {
                room: {
                    connect: {event_id: eventId}
                },
                type: 'system',
                content: 'A user applied to join the event .'
            }
        });

        await notifyApplied(tx, eventId, event.creator_id);

        return {
            id: application.id,
            event_id: application.event_id,
            applicant_id: application.applicant_id,
            status: application.status,
            created_at: application.created_at,
            room_id: event.room.id
        };
    });
}