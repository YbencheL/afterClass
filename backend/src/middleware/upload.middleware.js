import multer from "multer";
import AppError from '../utils/AppError.js';
import codes from '../utils/errorCodes.js';

// configure how Express receives uploaded images

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    }
});

// receive one image from an HTTP multipart request
// Multer parses multipart/form-data and places the file in req.file.
// We also convert Multer errors into our standard API error format.
export function receiveImage(req, res, next) {
    upload.single('file')(req, res, (error) => {
        if (!error)
            return next();

        if (error instanceof multer.MulterError) {
            const tooLarge = error.code === 'LIMIT_FILE_SIZE';

            return next(new AppError(tooLarge ? 'Image must be 5 MB or less' 
                : 'Invalid image upload', tooLarge ? 413 : 400, codes.VALIDATION_ERROR));
        }

        next(error);
    });
}