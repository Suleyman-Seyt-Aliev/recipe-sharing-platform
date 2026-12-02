// src/http.test.js
const express = require('express');
const request = require('supertest');
const requestIdMiddleware = require('./middlewares/requestId');
const errorHandler = require('./middlewares/errorHandler');
const validate = require('./middlewares/validate');
const schemas = require('./validators/schemas');
const { NotFoundError } = require('./domain/errors');

// Создаем тестовое приложение
const app = express();
app.use(requestIdMiddleware);
app.use(express.json());

// Фейковые роуты для проверки ошибок
app.post('/test-validate', validate(schemas.createUserSchema), (req, res) => res.sendStatus(200));
app.get('/test-404', (req, res, next) => next(new NotFoundError('Ресурс не найден')));
app.get('/test-500', (req, res, next) => next(new Error('Секретная ошибка базы данных')));

// Подключаем обработчик ошибок
app.use(errorHandler);

describe('HTTP Layer (Validation & Error Handling)', () => {
    // Тест 1: Ошибка валидации (400)
    test('1. Ошибка валидации возвращает 400 и details', async () => {
        const res = await request(app).post('/test-validate').send({ email: 'bad_email', password_hash: '123' });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
        expect(res.body.error.details[0].field).toBe('email');
    });

    // Тест 2: 404 Not Found
    test('2. Ошибка NotFound возвращает 404', async () => {
        const res = await request(app).get('/test-404');
        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });

    // Тест 3: 500 Internal Error (скрывает детали)
    test('3. Ошибка 500 не раскрывает текст клиенту, но отдает requestId', async () => {
        const res = await request(app).get('/test-500');
        expect(res.status).toBe(500);
        expect(res.body.error.code).toBe('INTERNAL_ERROR');
        expect(res.body.error.message).toBe('internal server error'); // Не "Секретная ошибка"
        expect(res.body.error.requestId).toBeDefined();
        expect(res.headers['x-request-id']).toBe(res.body.error.requestId); // ID в заголовке и теле совпадают
    });

    // Тест 4: Синтаксически неверный JSON (MALFORMED_JSON)
    test('4. Неверный JSON возвращает 400 MALFORMED_JSON', async () => {
        const res = await request(app)
            .post('/test-validate')
            .set('Content-Type', 'application/json')
            .send('{"email": "test@test.com", }'); // Битый JSON
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('MALFORMED_JSON');
    });
});