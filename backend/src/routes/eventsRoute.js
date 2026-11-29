import express from 'express';
import { body, query, param } from 'express-validator';

import { requireAuth } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import { EVENT_CATEGORIES } from '../utils/categories.js';
import { createEventController , getEventsController , 
    getEventByIdController, cancelEventController,
    getCreatedEventsController, getJoinedEventsController
    } from '../controllers/eventController.js';


const router = express.Router();

const createEventRules = [
    body('title')
        .isString().withMessage('Title must be a string').bail()
        .trim()
        .isLength({ min: 3, max: 100 })
        .withMessage('Title must be 3 to 100 characters'),

    body('category')
        .isString().withMessage('Category must be a string').bail()
        .isIn(EVENT_CATEGORIES)
        .withMessage('Invalid event category'),

    body('place')
        .isString().withMessage('Place must be a string').bail()
        .trim()
        .isLength({ min: 1, max: 200 })
        .withMessage('Place must be 1 to 200 characters'),

    body('needed_people')
        .isInt({ min: 1, max: 50})
        .withMessage('Participants must be between 1 and 50'),
    
    body('description')
        .optional()
        .isString().withMessage('Description must be a string').bail()
        .trim()
        .isLength({ max: 2000})
        .withMessage('Description is too long'),

    body('starts_at')
        .isISO8601({ strict: true })
        .withMessage('Invalid start date').bail()
        .matches(/Z$/)
        .withMessage('Start date must be UTC'),

    body('ends_at')
        .isISO8601({ strict: true})
        .withMessage('Invalid end date').bail()
        .matches(/Z$/)
        .withMessage('End date must be UTC')
];

//Pagination means returning a small number of records at a time,
// instead of returning everything.
const getEventsRules = [
    query('page')
        .optional()
        .isInt({ min: 1, max: 10000 })
        .withMessage('Invalid page'),
    
    query('category')
        .optional()
        .isIn(EVENT_CATEGORIES)
        .withMessage('Invalid event category'),
    
    query('limit')
        .optional()
        .isInt({ min: 1, max: 50})
        .withMessage('Limit must be between 1 and 50'),
    
    query('place')
        .optional()
        .isString().withMessage('Invalid place').bail()
        .trim()
        .isLength({ min: 1, max: 200 })
        .withMessage('Invalid place length'),
    
    query('from')
        .optional()
        .isISO8601({ strict: true })
        .withMessage('Invalid from date').bail()
        .matches(/Z$/)
        .withMessage('From date must be UTC'),

    query('to')
        .optional()
        .isISO8601({ strict: true})
        .withMessage('Invalid to date').bail()
        .matches(/Z$/)
        .withMessage('To date must be UTC'),
    
    query('sort')
        .optional()
        .isIn(['soonest', 'newest'])
        .withMessage('Invalid sort value'),

    query('free_slots')
        .optional()
        .isIn(['true', 'false'])
        .withMessage('free_slots must be true or false')
];

router.post(
    '/',
    requireAuth,
    createEventRules,
    validate,
    createEventController
);


router.get(
    '/',
    requireAuth,
    getEventsRules,
    validate,
    getEventsController
);

// const getMyEventsRules = [
//     query('page')
//         .optional()
//         .isInt({min: 1, max: 10000})
//         .withMessage('Invalid page'),
    
//     query('limit')
//         .optional()
//         .isInt({min: 1, max: 50})
//         .withMessage('Limit must be between 1 and 50'),
    
//     // Filter by the user's role.
//     query('role')
//         .optional()
//         .isIn(['creator', 'applicant'])
//         .withMessage('Invalid role'),

//     // Filter by the user's application status.
//     query('application_status')
//         .optional()
//         .isIn(['pending', 'accepted', 'rejected', 'withdrawn'])
//         .withMessage('Invalid application status'),

//     // Filter by the derived event state.
//     query('state')
//         .optional()
//         .isIn(['open', 'locked', 'cancelled', 'passed'])
//         .withMessage('Invalid event state'),

//     query('category')
//         .optional()
//         .isIn(EVENT_CATEGORIES)
//         .withMessage('Invalid event category'),

//     query('from')
//         .optional()
//         .isISO8601({ strict: true }).bail()
//         .matches(/Z$/)
//         .withMessage('From date must be UTC'),

//     query('to')
//         .optional()
//         .isISO8601({ strict: true }).bail()
//         .matches(/Z$/)
//         .withMessage('To date must be UTC')
// ];

// router.get(
//     '/mine',
//     requireAuth,
//     getMyEventsRules,
//     validate,
//     getMyEventsController
// );

router.get(
    '/me/created',
    requireAuth,
    getCreatedEventsController
);

router.get(
    '/me/joined',
    requireAuth,
    getJoinedEventsController
);

router.get(
    '/me/created',
    requireAuth,
    getCreatedEventsController
);

router.get(
    '/me/joined',
    requireAuth,
    getJoinedEventsController
);

router.get(
    '/:id',
    requireAuth,
    [
        param('id')
            .isUUID()
            .withMessage('Invalid event ID')
    ],
    validate,
    getEventByIdController
);

router.delete(
    '/:id',
    requireAuth,
    [
        param('id')
            .isUUID()
            .withMessage('Invalid event ID')
    ],
    validate,
    cancelEventController
);

export default router;