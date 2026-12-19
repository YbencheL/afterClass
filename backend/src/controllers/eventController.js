import { matchedData } from 'express-validator';
import catchAsync from '../utils/catchAsync.js';
import { createEvent, updateEvent, getEvents, getEventById, cancelEvent, getMyEventsByRole } from '../services/eventService.js';
import {publishSystemMessage, publishMemberRemoved, 
    publishNotifications
} from '../realtime/publisher.js';
import { isOnline } from '../realtime/connectionRegistry.js';

export const createEventController = catchAsync(async (req, res) => {
    const data = matchedData(req, { location: ['body'] });

    const event = await createEvent(req.user.id, data);

    res.status(201).json({
        status: 'success',
        data: {
            event
        }
    });
});

export const updateEventController = catchAsync(async (req, res) => {
    const data = matchedData(req, { locations: ['body'] });

    const result = await updateEvent(req.params.id, req.user.id, data);

    if (result.notifications.length > 0) {
        publishNotifications(result.notifications);
    }

    res.status(200).json({
        status: 'success',
        data: {
            event: result.event
        }
    });
});

export const getEventsController = catchAsync(async(req, res) => {
    const data = matchedData(req, { locations: ['query'] });

    const page = Number(data.page ?? 1);
    const limit = Number(data.limit ?? 10);

    const { events, total } = await getEvents(page, limit, {
        category: data.category,
        place: data.place,
        from: data.from,
        to: data.to,
        sort: data.sort,
        free_slots: data.free_slots,
        fits_schedule: data.fits_schedule,
    }, req.user.id);

    const totalPages  = Math.ceil(total / limit);

    res.status(200).json({
        status: 'success' ,
        data: {
            events,
            page,
            limit,
            total,
            totalPages
        }
    });
});

export const getEventByIdController = catchAsync(async (req, res) => {
    const event = await getEventById(req.params.id, req.user.id);

    // add online status to the event creator
    event.creator.is_online = isOnline(event.creator.id);

    //add online status to every accepted member
    for (const member of event.accepted_members) {
        member.is_online = isOnline(member.id);
    }

    res.status(200).json({
        status: 'success',
        data: {
            event: event
        }
    });
});


export const cancelEventController = catchAsync(async (req, res) => {
    const result = await cancelEvent(req.params.id, req.user.id );

    await publishSystemMessage(result.system_messages, result.removed_member_ids);

    for (const userId of result.removed_member_ids) {
        publishMemberRemoved({
            user_id: userId,
            room_id: result.room_id,
            event_id: result.id,
            reason: 'cancelled'
        });
    }

    publishNotifications(result.notifications);

    res.status(200).json({
        status: 'success',
        message: 'Event cancelled successfully',
        data: {
            event: {
                id: result.id,
                status: result.status,
                rejected_applications: result.rejected_applications
            }
        }
    });
});

export const getCreatedEventsController = catchAsync(async (req, res) => {
    const events = await getMyEventsByRole(req.user.id, 'creator');

    res.status(200).json({
        status: 'success',
        data: { events }
    });
});

export const getJoinedEventsController = catchAsync(async (req, res) => {
    const events = await getMyEventsByRole(req.user.id, 'applicant');
    
    res.status(200).json({
        status: 'success',
        data: { events }
    });
});