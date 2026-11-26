import { matchedData } from "express-validator";
import catchAsync from "../utils/catchAsync.js";
import { createRating, getEventRatings } from "../services/ratingService.js";

export const createRatingController = catchAsync(async (req, res) => {
    const data = matchedData(req, {locations: ['body']});

    const rating = await createRating(req.params.id, req.user.id, data);

    res.status(201).json({
        status: 'success',
        data: {rating}
    });
});

export const getEventRatingsController = catchAsync(async (req, res) => {
    const result = await getEventRatings(req.params.id);

    res.status(200).json({
        status: 'success',
        data: result
    });
});