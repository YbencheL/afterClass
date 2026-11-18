import catchAsync from "../utils/catchAsync.js";
import { applyToEvent, withdrawApplication,
    acceptApplication, rejectApplication, 
    kickApplication, listEventApplications } from "../services/applicationService.js";
import { application } from "express";

export const applyToEventController = catchAsync(async (req, res) => {
    const application = await applyToEvent(
        req.params.id,
        req.user.id
    );

    res.status(201).json({
        status: 'success',
        data: {
            application: application
        }
    });
});

export const withdrawApplicationController = catchAsync(async (req, res) => {
    const result = await withdrawApplication(
        req.params.id,
        req.user.id
    );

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
    const application = await rejectApplication(req.params.id, req.user.id);

    res.status(200).json({
        status: 'success',
        message: 'Application rejected successfully',
        data: {
            application: application
        }
    });
});

export const kickApplicationController = catchAsync( async (req, res) => {
    const  result = await kickApplication(req.params.id, req.user.id);
    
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