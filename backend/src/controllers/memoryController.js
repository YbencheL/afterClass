import { matchedData } from 'express-validator';
import catchAsync from '../utils/catchAsync.js';
import {
    listMemories,
    getMemoryByEventId,
    addMemoryPhoto,
    deleteMemoryPhoto,
    toggleMemoryHeart,
    addMemoryComment,
} from '../services/memoryService.js';

export const listMemoriesController = catchAsync(async (req, res) => {
    const data = matchedData(req, { locations: ['query'] });

    const memories = await listMemories(req.user.id, {
        filter: data.filter,
        sort: data.sort,
    });

    res.status(200).json({
        status: 'success',
        data: {
            memories,
        },
    });
});

export const getMemoryByEventIdController = catchAsync(async (req, res) => {
    const memory = await getMemoryByEventId(req.params.eventId, req.user.id);

    res.status(200).json({
        status: 'success',
        data: {
            memory,
        },
    });
});

export const addMemoryPhotoController = catchAsync(async (req, res) => {
    const photo = await addMemoryPhoto(
        req.params.eventId,
        req.user.id,
        req.file,
        req.body?.caption,
    );

    res.status(201).json({
        status: 'success',
        data: {
            photo,
        },
    });
});

export const deleteMemoryPhotoController = catchAsync(async (req, res) => {
    await deleteMemoryPhoto(req.params.eventId, req.params.photoId, req.user.id);

    res.status(200).json({
        status: 'success',
        message: 'Photo removed',
    });
});

export const toggleMemoryHeartController = catchAsync(async (req, res) => {
    const result = await toggleMemoryHeart(req.params.eventId, req.user.id);

    res.status(200).json({
        status: 'success',
        data: result,
    });
});

export const addMemoryCommentController = catchAsync(async (req, res) => {
    const data = matchedData(req, { locations: ['body'] });
    const comment = await addMemoryComment(req.params.eventId, req.user.id, data.content);

    res.status(201).json({
        status: 'success',
        data: {
            comment,
        },
    });
});
