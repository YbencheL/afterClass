import catchAsync from "../utils/catchAsync.js";
import { applyToEvent } from "../services/applicationService.js";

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