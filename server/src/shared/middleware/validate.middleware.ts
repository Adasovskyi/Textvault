import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodType } from 'zod';

interface ValidationSchemas {
    body?: ZodType;
    params?: ZodType;
    query?: ZodType;
}

export const validate =
    (schemas: ValidationSchemas) =>
        (req: Request, res: Response, next: NextFunction): void => {
            try {
                if (schemas.params) {
                    req.params = schemas.params.parse(req.params) as Request['params'];
                }
                if (schemas.query) {
                    const parsedQuery = schemas.query.parse(req.query) as Request['query'];
                    Object.assign(req.query, parsedQuery);
                }
                if (schemas.body) {
                    req.body = schemas.body.parse(req.body);
                }
                next();
            } catch (error) {
                if (error instanceof ZodError) {
                    const details = error.issues.map((issue) => ({
                        path: issue.path.join('.'),
                        message: issue.message,
                    }));
                    res.status(400).json({
                        message: details[0]?.message || 'Invalid input',
                        errors: details,
                    });
                    return;
                }
                next(error);
            }
        };