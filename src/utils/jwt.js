// src/utils/jwt.js
const jwt = require('jsonwebtoken');
const config = require('../config');

// Генерация токена
function generateToken(userId, role) {
    const payload = {
        sub: userId, // subject (кто владелец токена)
        role: role
    };
    
    return jwt.sign(payload, config.jwt.secret, {
        expiresIn: config.jwt.ttl
    });
}

// Проверка токена
function verifyToken(token) {
    try {
        return jwt.verify(token, config.jwt.secret);
    } catch (error) {
        return null; // Если токен протух или подпись неверная - возвращаем null
    }
}

module.exports = { generateToken, verifyToken };