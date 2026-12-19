import catchAsync from '../utils/catchAsync.js';
import { uploadAvatar, deleteAvatar, getUploadFile,
    uploadEventCover, deleteEventCover,
    addEventImage, deleteEventImage
 } from '../services/uploadService.js';
import AppError from '../utils/AppError.js';
import codes from '../utils/errorCodes.js';

// Upload or replace the authenticated user's avatar
export const uploadAvatarController = catchAsync(async (req, res) => {
    const result = await uploadAvatar(req.user.id, req.file);

    res.status(200).json({
        status: 'success',
        data: result
    });
});

//Delete the authenticated user's avatar
export const deleteAvatarController = catchAsync(async (req, res) => {
    const result = await deleteAvatar(req.user.id);

    res.status(200).json({
        status: 'success',
        data: result
    });
});

//send an uploaded image to the client
export const getUploadFileController = (req, res, next) => {
    try {
        const {root , filename } = getUploadFile(req.params.kind, req.params.name);

        //allow images to be displayed from the frontend's origin 
        res.set({
            'X-Content-Type-Options': 'nosniff',
            'Cross-Origin-Resource-Policy': 'cross-origin',
            'Cache-Control': 'private, max-age=86400'
        });

        //express reads the file and sends it as an HTTP response
        res.sendFile(filename, {root}, (error) => {
            if (!error)
                return;
            
            if (error.status === 404 || error.code === 'ENOENT') {
                return next(new AppError('Image not found', 404, codes.NOT_FOUND));
            }

            next(error);
        });
    } catch (error) {
        next(error);
    }
};

//upload or replace a cover for an event
export const uploadEventCoverController = catchAsync( async (req, res) => {
    const result = await uploadEventCover(req.params.eventId, req.user.id, req.file);

    res.status(200).json({
        status: 'success',
        data: result
    });
});

// remove the event cover
export const deleteEventCoverController = catchAsync(async (req, res) => {
    const result = await deleteEventCover(req.params.eventId, req.user.id);

    res.status(200).json({
        status: 'success',
        data: result
    });
});

// add an image to an event's gallery
export const addEventImageController = catchAsync(async (req, res) => {
    const result = await addEventImage(req.params.eventId, req.user.id, req.file);

    res.status(201).json({
        status: 'success',
        data: result
    });
});

// remove an image from an event's gallery
export const deleteEventImageController = catchAsync(async (req, res) => {
    const result = await deleteEventImage(req.params.eventId, req.params.imageId, req.user.id);

    res.status(200).json({
        status: 'success',
        data: result
    });
});