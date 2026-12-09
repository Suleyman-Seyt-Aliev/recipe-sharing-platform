// src/http.test.js
const express = require('express');
const request = require('supertest');
const requestIdMiddleware = require('./middlewares/requestId');
const errorHandler = require('./middlewares/errorHandler');
const validate = require('./middlewares/validate');
const authMiddleware = require('./middlewares/authMiddleware');
const authorize = require('./middlewares/rbacMiddleware');
const schemas = require('./validators/schemas');
const { NotFoundError } = require('./domain/errors');
const { generateToken } = require('./utils/jwt');

const app = express();
app.use(requestIdMiddleware);
app.use(express.json());

// Фейковые роуты для проверки
app.post('/test-validate', validate(schemas.registerSchema), (req, res) => res.sendStatus(200));
app.get('/test-404', (req, res, next) => next(new NotFoundError('Ресурс не найден')));
app.get('/test-500', (req, res, next) => next(new Error('Секретная ошибка базы данных')));
app.get('/test-protected', authMiddleware, (req, res) => res.json({ user: req.user }));
app.post('/test-admin', authMiddleware, authorize('editor'), (req, res) => res.sendStatus(200));

app.use(errorHandler);

describe('HTTP Layer (Validation, Errors & Security)', () => {
    // ТЕСТЫ ВАЛИДАЦИИ (из ЛР 8)
    test('1. Ошибка валидации возвращает 400 и details', async () => {
        const res = await request(app).post('/test-validate').send({ email: 'bad_email', password: '123' }); // Пароль < 8
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    test('2. Ошибка NotFound возвращает 404', async () => {
        const res = await request(app).get('/test-404');
        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });

    test('3. Ошибка 500 не раскрывает текст клиенту', async () => {
        const res = await request(app).get('/test-500');
        expect(res.status).toBe(500);
        expect(res.body.error.message).toBe('internal server error');
        expect(res.body.error.requestId).toBeDefined();
    });

    test('4. Неверный JSON возвращает 400 MALFORMED_JSON', async () => {
        const res = await request(app).post('/test-validate').set('Content-Type', 'application/json').send('{"email": ');
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('MALFORMED_JSON');
    });

    // НОВЫЕ ТЕСТЫ БЕЗОПАСНОСТИ (ЛР 9)
    test('5. Защищенный эндпоинт без токена возвращает 401 UNAUTHORIZED', async () => {
        const res = await request(app).get('/test-protected');
        expect(res.status).toBe(401);
        expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    test('6. Защищенный эндпоинт с неверным токеном возвращает 401', async () => {
        const res = await request(app).get('/test-protected').set('Authorization', 'Bearer invalid.token');
        expect(res.status).toBe(401);
        expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    test('7. Пользователь с ролью author получает 403 FORBIDDEN на админский роут', async () => {
        const token = generateToken('uuid-1', 'author'); // роль author
        const res = await request(app).post('/test-admin').set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(403);
        expect(res.body.error.code).toBe('FORBIDDEN');
    });

    test('8. Пользователь с ролью editor успешно проходит на админский роут', async () => {
        const token = generateToken('uuid-2', 'editor'); // роль editor
        const res = await request(app).post('/test-admin').set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(200);
    });
});