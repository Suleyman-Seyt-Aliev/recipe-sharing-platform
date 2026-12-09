// src/config/index.js
require('dotenv').config();

const config = {
    port: process.env.PORT || 3000,
    appName: process.env.APP_NAME || 'API',
    version: process.env.APP_VERSION || '1.0.0',
    env: process.env.NODE_ENV || 'development',
    db: {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5433', 10),
        user: process.env.DB_USER || 'app_user',
        password: process.env.DB_PASSWORD || 'dbpassword',
        database: process.env.DB_NAME || 'recipe_db',
        maxConns: parseInt(process.env.DB_MAX_CONNS || '10', 10)
    },
    jwt: {
        // Добавил дефолтное значение для секрета, чтобы тесты работали
        secret: process.env.JWT_SECRET || 'default_secret_for_tests_only',
        ttl: parseInt(process.env.JWT_TTL || '3600', 10)
    }
};

// Проверка обязательных переменных
// Если мы запускаем тесты (NODE_ENV === 'test'), мы пропускаем эту проверку
if (process.env.NODE_ENV !== 'test') {
    const requiredVars = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
    for (const varName of requiredVars) {
        if (!process.env[varName]) {
            console.error(`[CONFIG] Ошибка: Обязательная переменная окружения ${varName} не задана!`);
            process.exit(1);
        }
    }
}

module.exports = config;