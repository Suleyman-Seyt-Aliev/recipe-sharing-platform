// src/middlewares/rbacMiddleware.js
const { ForbiddenError } = require('../domain/errors');

// Эта функция принимает список разрешенных ролей (например, 'editor')
const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        // req.user создается в authMiddleware, который должен выполняться ДО этого
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return next(new ForbiddenError('Недостаточно прав для выполнения операции'));
        }
        next();
    };
};

module.exports = authorize;