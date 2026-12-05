import prisma from "../db.js";
import catchAsync from "../utils/catchAsync.js";
import { matchedData } from "express-validator";
import csv from "fast-csv";

const dataExportController = catchAsync(async function(req, res) {
    const Data = matchedData(req, { locations: ['params', 'query'] });

    const dataset = Data.dataset;
    const format = Data.format || 'json';

    let data;
    switch (dataset) {
        case 'users':
            data = await prisma.user.findMany();
            break;
        case 'events':
            data = await prisma.event.findMany();
            break;
        case 'ratings':
            data = await prisma.rating.findMany();
            break;
        case 'rooms':
            data = await prisma.room.findMany();
            break;
        default:
            throw new Error('Invalid dataset');
    }
    
    if (format === 'json') {
        res.setHeader('Content-Type', 'application/json');
        res.status(200).json(data);
    } else if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${dataset}.csv"`);
        csv.writeToStream(res, data);
    }
});

export { dataExportController };