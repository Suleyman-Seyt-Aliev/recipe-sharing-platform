// src/middlewares/authMiddleware.js
const { verifyToken } = require('../utils/jwt');
const { UnauthorizedError } = require('../domain/errors');

function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;

    // 1. Проверяем, есть ли заголовок и начинается ли он с "Bearer "
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(new UnauthorizedError('Требуется авторизация'));
    }

    // 2. Извлекаем сам токен (отрезаем слово "Bearer ")
    const token = authHeader.split(' ')[1];

    // 3. Проверяем токен
    const decoded = verifyToken(token);
    if (!decoded) {
        return next(new UnauthorizedError('Неверный или истекший токен'));
    }

    // 4. Сохраняем данные пользователя в запрос, чтобы контроллеры знали, кто это
    req.user = { id: decoded.sub, role: decoded.role };
    next();
}

module.exports = authMiddleware;