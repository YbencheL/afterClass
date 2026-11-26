import {matchedData} from 'express-validator';
import catchAsync from '../utils/catchAsync.js';
import { getMessages, postMessage,
    listRooms, markAsRead
 } from '../services/roomService.js';
import { publishRoomMessage, publishUnreadCount } from '../realtime/publisher.js';


export const getMessagesController = catchAsync(async (req, res) => {
    const data = matchedData(req, {locations: ['query']});

    const beforeId = data.before_id === undefined ? null : Number(data.before_id);

    const limit = Number(data.limit ?? 20);

    const result = await getMessages(req.params.id, req.user.id, beforeId, limit);

    res.status(200).json({
        status: 'success',
        data: result
    });
});

export const postMessageController = catchAsync(async (req, res) => {
    //Get the validated content from the HTTP request
    const data = matchedData(req, {locations: ['body']});

    // Save the message in PostgreSQL
    const message = await postMessage(req.params.id, req.user.id, data.content);

    // the database transaction has completed
    //notify connected room memebers in real time
    await publishRoomMessage(message);

    //return the newly created message
    res.status(201).json({
        status: 'success',
        data: {message}
    });
});

export const listRoomsController = catchAsync(async (req, res) => {
    //list only rooms accessible to the authenticated user.
    const rooms = await listRooms(req.user.id);

    res.status(200).json({
        status: 'success',
        data: { rooms }
    });
});

export const markAsReadController = catchAsync(async (req, res) => {
    //retrieve the validated message ID.
    const data = matchedData(req, {locations: ['body']});

    //update the authenticated user's read position 
    const result = await markAsRead(req.params.id, req.user.id, Number(data.last_read_message_id));

    // Send the new count to all WebSocket connections of this user.
    publishUnreadCount(req.user.id, result.room_id, result.unread_count);

    res.status(200).json({
        status: 'success',
        data: result
    });
});