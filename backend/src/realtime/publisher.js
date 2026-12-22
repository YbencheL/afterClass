import { getRoomMemberIds, getUnreadCount } from "../services/roomService.js";
import { sendToUser } from "./connectionRegistry.js";

// broadcast a saved message to the room's current members
export async function publishRoomMessage(message) {
    try {
        //get the creator and accepted applicants from PostgreSql
        const memberIds = await getRoomMemberIds(message.room_id);

        //send the same message to all connected members
        for (const userId of memberIds) {
            sendToUser(userId, 'room.message', { message });

            if (message.type !== 'user')
                continue;

            if (message.sender?.id === userId)
                continue;

            const unreadCount = await getUnreadCount(message.room_id, userId);
            publishUnreadCount(userId, message.room_id, unreadCount);
        }
    } catch (error) {
        // broadcasting happens after saving the message 
        // a webSocket failure must not turn a successful save into HTTP 500.
        console.error('Room message broadcast failed:', error);
    }
}

//broadcast system message that were saved durning a database transaction 

export async function publishSystemMessage(messages, extraUserIds = []) {
    for (const message of messages ?? []) {
        // convert the prisma message into our public websocket format
        const publicMessage = {
            id: message.id,
            room_id: message.room_id, 
            type: message.type,
            content: message.content,
            created_at: message.created_at,
            sender: null
        }
        await publishRoomMessage(publicMessage);

        //also send the cancellation announcemment to format members
        for (const userId of extraUserIds) {
            sendToUser(userId, 'room.message', { message: publicMessage});
        }
    }
}

export function publishMemberRemoved(details) {
    if (!details?.user_id || !details?.room_id)
        return;

    sendToUser(details.user_id, 'room.member_removed', {
        room_id: details.room_id,
        event_id: details.event_id,
        reason: details.reason
    });
}

//send a new notification to one connected user
export function publishNotification(userId, notification) {
    if (!userId || !notification)
        return;

    try {
        // send to all active WebSocket connections of this user
        sendToUser(userId, 'notification.new', {notification: notification}); 
    } catch (error) {
        // websocket failure must not undo a successful database operation
        console.error('Notification broadcast failed:', error);
    }
}

//send multiple saved notifications to their correct users
export function publishNotifications(notifications = []) {
    for (const item of notifications) {
        publishNotification(item.user_id, item.notification);
    }
}

// inform all browser tabs of one user about a new unread count
export function publishUnreadCount(userId, roomId, unreadCount) {
    sendToUser(userId, 'room.unread', {
        room_id: roomId,
        unread_count: unreadCount
    })
}

// broadcast a new direct message to both participants
export function publishDirectMessage(userIds, message, meta = null) {
    try {
        for (const userId of userIds) {
            sendToUser(userId, 'dm.message', meta ? { message, conversation: meta } : { message });
        }
    } catch (error) {
        console.error('Direct message broadcast failed:', error);
    }
}

// broadcast a DM conversation event (e.g. request accepted or deleted)
export function publishDmEvent(userIds, eventName, payload) {
    try {
        for (const userId of userIds) {
            sendToUser(userId, eventName, payload);
        }
    } catch (error) {
        console.error('Direct message event broadcast failed:', error);
    }
}

// broadcast friend request / friendship state changes
export function publishFriendEvent(userIds, eventName, payload) {
    try {
        for (const userId of userIds) {
            sendToUser(userId, eventName, payload);
        }
    } catch (error) {
        console.error('Friend event broadcast failed:', error);
    }
}

// broadcast an updated/new poll to all current room members
export async function publishRoomPoll(roomId, poll) {
    try {
        const memberIds = await getRoomMemberIds(roomId);
        for (const userId of memberIds) {
            sendToUser(userId, 'room.poll', { room_id: roomId, poll });
        }
    } catch (error) {
        console.error('Room poll broadcast failed:', error);
    }
}