import rateLimit from 'express-rate-limit';

export const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    message: { message: 'Too many login attempts. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});

export const cryptoRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    message: { message: 'The limit on cryptographic requests has been exceeded. Please wait a minute.' },
    standardHeaders: true,
    legacyHeaders: false,
});

export const sharedPackageRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    message: { message: 'Too many requests for public links. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});