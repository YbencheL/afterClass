import { application } from "express";
import catchAsync from "../utils/catchAsync.js";
import { applyToEvent, withdrawApplication,
    acceptApplication, rejectApplication, 
    kickApplication, listEventApplications } from "../services/applicationService.js";
import { publishSystemMessage, publishMemberRemoved,
    publishNotification, publishNotifications
 } from "../realtime/publisher.js";


export const applyToEventController = catchAsync(async (req, res) => {
    const result = await applyToEvent(req.params.id, req.user.id);

    // the transaction has committed , Notify the event creator only
    publishNotification(result.notification_user_id, result.notification);

    res.status(201).json({
        status: 'success',
        data: {
            application: result.application
        }
    });
});

export const withdrawApplicationController = catchAsync(async (req, res) => {
    const result = await withdrawApplication(
        req.params.id,
        req.user.id
    );

    await publishSystemMessage(result.system_messages);

    // inform the user if they lose room access
    if (result.member_removed) {
        publishMemberRemoved(result.member_removed);
    }

    publishNotifications(result.notifications);

    res.status(200).json({
        status: 'success',
        message: 'Application withdrawn successfully',
        data: {
            application: result.application,
            event_status: result.event_status
        }
    });
});

export const acceptApplicationController = catchAsync(async (req, res) => {
    const result = await acceptApplication(
        req.params.id,
        req.user.id
    );

    // the transaction has finished successfully 
    // broadcast the exact system messages saved in PostgreSQL
    await publishSystemMessage(result.system_messages);

    publishNotifications(result.notifications);

    res.status(200).json({
        status: 'success',
        message: 'Application accepted successfully',
        data: {
            application: result.application,
            event_status: result.event_status
        }
    });
});

export const rejectApplicationController = catchAsync(async (req, res) => {
    const result = await rejectApplication(req.params.id, req.user.id);

    await publishSystemMessage(result.system_messages);

    publishNotifications(result.notifications);

    res.status(200).json({
        status: 'success',
        message: 'Application rejected successfully',
        data: {
            application: result.application
        }
    });
});

export const kickApplicationController = catchAsync( async (req, res) => {
    const  result = await kickApplication(req.params.id, req.user.id);
    
    await publishSystemMessage(result.system_messages);

    // inform the kicked user to remaining room members
    publishMemberRemoved(result.member_removed);

    publishNotifications(result.notifications);

    res.status(200).json({
        status: 'success',
        message: 'participant kicked successfully',
        data: {
            application: result.application,
            event_status: result.event_status
        }
    });

});

export const listEventApplicationsController = catchAsync(async (req, res) => {
    const applications = await listEventApplications(req.params.id, req.user.id);

    res.status(200).json({
        status: 'success',
        data: {
            applications
        }
    });
});