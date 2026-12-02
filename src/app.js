const express = require('express');
const config = require('./config');
const { connectWithRetry, getPool } = require('./repositories/database');
const healthController = require('./controllers/healthController');

// Импорт middleware
const requestIdMiddleware = require('./middlewares/requestId');
const validate = require('./middlewares/validate');
const errorHandler = require('./middlewares/errorHandler');
const schemas = require('./validators/schemas');

// Репозитории
const PostgresUserRepository = require('./repositories/userRepository');
const PostgresRecipeRepository = require('./repositories/recipeRepository');

// Сервисы
const RecipeService = require('./services/recipeService');
const UserService = require('./services/userService');

// Контроллеры
const RecipeController = require('./controllers/recipeController');
const UserController = require('./controllers/userController');

const app = express();

// ВАЖНО: requestId должен быть самым первым!
app.use(requestIdMiddleware);
app.use(express.json()); // Парсер JSON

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

        // Роутинг с валидацией (Требование B1, B3)
        // Обрати внимание: мы передаем validate(schemas.xxx) ПЕРЕД контроллером
        app.post('/api/v1/recipes', validate(schemas.createRecipeSchema), recipeController.create);
        app.get('/api/v1/recipes', validate(schemas.listQuerySchema, 'query'), recipeController.list);
        app.get('/api/v1/recipes/:id', validate(schemas.idParamSchema, 'params'), recipeController.getById);
        app.put('/api/v1/recipes/:id', validate(schemas.idParamSchema, 'params'), validate(schemas.updateRecipeSchema), recipeController.update);
        app.delete('/api/v1/recipes/:id', validate(schemas.idParamSchema, 'params'), recipeController.delete);

        app.post('/api/v1/users', validate(schemas.createUserSchema), userController.create);
        app.get('/api/v1/users/:id', validate(schemas.idParamSchema, 'params'), userController.getById);
        app.delete('/api/v1/users/:id', validate(schemas.idParamSchema, 'params'), userController.delete);

        // Обработчик ошибок всегда подключается в самом конце!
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