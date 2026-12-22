import catchAsync from '../utils/catchAsync.js';
import {
    joinWaitlist,
    leaveWaitlist,
    listEventWaitlist,
    toggleSavedEvent,
    listSavedEvents,
    getEventShareQr,
    listConversations,
    getOrCreateConversation,
    listDirectMessages,
    markDirectConversationRead,
    getDmUnreadCount,
    sendDirectMessage,
    acceptDirectConversationRequest,
    deleteDirectConversationRequest,
    listRoomPolls,
    createRoomPoll,
    votePoll,
    createReport,
    listAdminReports,
    resolveReport,
} from '../services/featureService.js';
import { publishDirectMessage, publishDmEvent, publishRoomPoll } from '../realtime/publisher.js';

// Waitlist
export const joinWaitlistController = catchAsync(async (req, res) => {
    const data = await joinWaitlist(req.params.eventId, req.user.id);
    res.status(201).json({ status: 'success', data });
});

export const leaveWaitlistController = catchAsync(async (req, res) => {
    const data = await leaveWaitlist(req.params.eventId, req.user.id);
    res.status(200).json({ status: 'success', data });
});

export const listEventWaitlistController = catchAsync(async (req, res) => {
    const waitlist = await listEventWaitlist(req.params.eventId, req.user.id);
    res.status(200).json({ status: 'success', data: { waitlist } });
});

// Saved events
export const toggleSavedEventController = catchAsync(async (req, res) => {
    const data = await toggleSavedEvent(req.params.eventId, req.user.id);
    res.status(200).json({ status: 'success', data });
});

export const listSavedEventsController = catchAsync(async (req, res) => {
    const events = await listSavedEvents(req.user.id);
    res.status(200).json({ status: 'success', data: { events } });
});

// Share QR
export const getEventShareQrController = catchAsync(async (req, res) => {
    const data = await getEventShareQr(req.params.eventId);
    res.status(200).json({ status: 'success', data });
});

// Direct messages
export const listConversationsController = catchAsync(async (req, res) => {
    const conversations = await listConversations(req.user.id);
    res.status(200).json({ status: 'success', data: { conversations } });
});

export const getOrCreateConversationController = catchAsync(async (req, res) => {
    const conversation = await getOrCreateConversation(req.user.id, req.params.friendId);
    res.status(200).json({ status: 'success', data: { conversation } });
});

export const listDirectMessagesController = catchAsync(async (req, res) => {
    const messages = await listDirectMessages(req.params.conversationId, req.user.id);
    res.status(200).json({ status: 'success', data: { messages } });
});

export const getDmUnreadCountController = catchAsync(async (req, res) => {
    const data = await getDmUnreadCount(req.user.id);
    res.status(200).json({ status: 'success', data });
});

export const markDmReadController = catchAsync(async (req, res) => {
    const data = await markDirectConversationRead(req.params.conversationId, req.user.id);
    res.status(200).json({ status: 'success', data });
});

export const sendDirectMessageController = catchAsync(async (req, res) => {
    const { message, wasAccepted, meta, recipientIds } = await sendDirectMessage(
        req.params.conversationId,
        req.user.id,
        req.body.content,
    );
    publishDirectMessage(recipientIds, message, meta);
    if (wasAccepted) {
        publishDmEvent(recipientIds, 'dm.request_accepted', { conversation_id: req.params.conversationId });
    }
    res.status(201).json({ status: 'success', data: { message, conversation: meta } });
});

export const acceptDmRequestController = catchAsync(async (req, res) => {
    const { conversation_id, recipientIds } = await acceptDirectConversationRequest(
        req.params.conversationId,
        req.user.id,
    );
    publishDmEvent(recipientIds, 'dm.request_accepted', { conversation_id });
    res.status(200).json({ status: 'success', data: { conversation_id } });
});

export const deleteDmRequestController = catchAsync(async (req, res) => {
    const { conversation_id, recipientIds } = await deleteDirectConversationRequest(
        req.params.conversationId,
        req.user.id,
    );
    publishDmEvent(recipientIds, 'dm.request_deleted', { conversation_id });
    res.status(200).json({ status: 'success', data: { conversation_id } });
});

// Chat polls
export const listRoomPollsController = catchAsync(async (req, res) => {
    const polls = await listRoomPolls(req.params.roomId, req.user.id);
    res.status(200).json({ status: 'success', data: { polls } });
});

export const createRoomPollController = catchAsync(async (req, res) => {
    const { poll, broadcastPoll } = await createRoomPoll(
        req.params.roomId,
        req.user.id,
        req.body.question,
        req.body.options,
    );
    await publishRoomPoll(req.params.roomId, broadcastPoll);
    res.status(201).json({ status: 'success', data: { poll } });
});

export const votePollController = catchAsync(async (req, res) => {
    const { roomId, poll, broadcastPoll } = await votePoll(
        req.params.pollId,
        req.body.option_id,
        req.user.id,
    );
    await publishRoomPoll(roomId, broadcastPoll);
    res.status(200).json({ status: 'success', data: { poll } });
});

// Moderation reports
export const createReportController = catchAsync(async (req, res) => {
    const report = await createReport(req.user.id, req.body);
    res.status(201).json({ status: 'success', data: { report } });
});

export const listAdminReportsController = catchAsync(async (req, res) => {
    const reports = await listAdminReports(req.query.status);
    res.status(200).json({ status: 'success', data: { reports } });
});

export const resolveReportController = catchAsync(async (req, res) => {
    const report = await resolveReport(req.params.reportId, req.user.id, req.body.status);
    res.status(200).json({ status: 'success', data: { report } });
});
