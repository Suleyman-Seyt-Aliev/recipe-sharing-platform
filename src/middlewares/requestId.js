// src/middlewares/requestId.js
const { randomUUID } = require('crypto');

function requestIdMiddleware(req, res, next) {
    // Если клиент сам прислал ID, используем его, иначе генерируем новый
    const requestId = req.headers['x-request-id'] || randomUUID();
    
    // Сохраняем в объект запроса, чтобы другие middleware/контроллеры могли его видеть
    req.id = requestId;
    
    // Обязательно возвращаем в заголовке (Требование B7)
    res.setHeader('X-Request-ID', requestId);
    
    next();
}

module.exports = requestIdMiddleware;