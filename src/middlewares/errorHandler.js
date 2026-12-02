// src/middlewares/errorHandler.js
const { 
    NotFoundError, 
    InvalidInputError, 
    AlreadyExistsError, 
    ConflictError 
} = require('../domain/errors');

const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    // Единый формат ответа (Таблица 2)
    const errorResponse = {
        error: {
            code: 'INTERNAL_ERROR',
            message: 'internal server error',
            details: [],
            requestId: req.id || 'unknown', // Берем ID из нашего middleware
            timestamp: new Date().toISOString()
        }
    };

    let status = 500;

    // 1. Ошибки валидации Joi (Требование B6)
    if (err.name === 'ValidationError' && err.details) {
        status = 400;
        errorResponse.error.code = 'VALIDATION_ERROR';
        errorResponse.error.message = 'request validation failed';
        errorResponse.error.details = err.details;
    }
    // 2. Синтаксическая ошибка JSON (Express body-parser) (Требование B4)
    else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        status = 400;
        errorResponse.error.code = 'MALFORMED_JSON';
        errorResponse.error.message = 'request body is not valid JSON';
    }
    // 3. Доменные ошибки (из сервисов)
    else if (err instanceof InvalidInputError) {
        status = 400;
        errorResponse.error.code = 'INVALID_INPUT';
        errorResponse.error.message = err.message;
    } 
    else if (err instanceof NotFoundError) {
        status = 404;
        errorResponse.error.code = 'NOT_FOUND';
        errorResponse.error.message = err.message;
    } 
    else if (err instanceof AlreadyExistsError || err instanceof ConflictError) {
        status = 409;
        errorResponse.error.code = 'CONFLICT';
        errorResponse.error.message = err.message;
    }

    // 4. Непредвиденные ошибки 500 (Требование B7)
    if (status === 500) {
        // Полный текст и стек пишем в журнал (консоль), СВЯЗЫВАЯ С requestId
        console.error(`[REQUEST_ID: ${req.id}] Unhandled error:`, err);
        // Клиенту отдаем только общее сообщение (оно уже в errorResponse)
    }

    res.status(status).json(errorResponse);
};

module.exports = errorHandler;