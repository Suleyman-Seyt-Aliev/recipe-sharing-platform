// src/app.js
const express = require('express');
const config = require('./config');
const { connectWithRetry, getPool } = require('./repositories/database');
const healthController = require('./controllers/healthController');

const requestIdMiddleware = require('./middlewares/requestId');
const validate = require('./middlewares/validate');
const errorHandler = require('./middlewares/errorHandler');
const authMiddleware = require('./middlewares/authMiddleware');
const authorize = require('./middlewares/rbacMiddleware');
const schemas = require('./validators/schemas');

const PostgresUserRepository = require('./repositories/userRepository');
const PostgresRecipeRepository = require('./repositories/recipeRepository');

const RecipeService = require('./services/recipeService');
const UserService = require('./services/userService');

const RecipeController = require('./controllers/recipeController');
const UserController = require('./controllers/userController');

const app = express();

app.use(requestIdMiddleware);
app.use(express.json());

// ==========================================
// ПУБЛИЧНЫЕ МАРШРУТЫ
// ==========================================
app.get('/api/v1/health', healthController.getHealth);

async function startServer() {
    try {
        console.log('[CONFIG] Переменные окружения загружены');
        await connectWithRetry();
        const pool = getPool();

        const userRepo = new PostgresUserRepository(pool);
        const recipeRepo = new PostgresRecipeRepository(pool);

        const recipeService = new RecipeService(recipeRepo);
        const userService = new UserService(userRepo);

        const recipeController = new RecipeController(recipeService);
        const userController = new UserController(userService);

        // Аутентификация (без токена)
        app.post('/api/v1/auth/register', validate(schemas.registerSchema), userController.register);
        app.post('/api/v1/auth/login', validate(schemas.loginSchema), userController.login);

        // ==========================================
        // ЗАЩИЩЕННЫЕ МАРШРУТЫ (ниже применяется authMiddleware)
        // ==========================================
        app.use(authMiddleware);

        // Рецепты
        app.get('/api/v1/recipes', validate(schemas.listQuerySchema, 'query'), recipeController.list);
        app.get('/api/v1/recipes/:id', validate(schemas.idParamSchema, 'params'), recipeController.getById);
        
        // Создавать могут только author и editor
        app.post('/api/v1/recipes', authorize('author', 'editor'), validate(schemas.createRecipeSchema), recipeController.create);
        
        // Обновлять и удалять могут только владельцы (проверка внутри сервиса)
        app.put('/api/v1/recipes/:id', validate(schemas.idParamSchema, 'params'), validate(schemas.updateRecipeSchema), recipeController.update);
        app.delete('/api/v1/recipes/:id', validate(schemas.idParamSchema, 'params'), recipeController.delete);

        // Пользователи
        app.get('/api/v1/users/:id', validate(schemas.idParamSchema, 'params'), userController.getById);

        // Обработчик ошибок
        app.use(errorHandler);

        app.listen(config.port, () => {
            console.log(`[HTTP] Сервер запущен на порту ${config.port}`);
        });
    } catch (err) {
        console.error('Критическая ошибка при запуске:', err);
        process.exit(1);
    }
}

startServer();