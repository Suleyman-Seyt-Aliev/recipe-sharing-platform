// src/middlewares/validate.js

// Эта функция принимает схему Joi и часть запроса (body, query или params)
const validate = (schema, source = 'body') => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req[source], {
            abortEarly: false, // Собирать ВСЕ ошибки, а не только первую
            stripUnknown: true // Удалить неизвестные поля (на всякий случай)
        });

        if (error) {
            // Форматируем ошибки Joi в наш стандартный вид (details)
            const details = error.details.map(err => ({
                field: err.path.join('.'),
                issue: err.message
            }));

            // Создаем объект ошибки и передаем его в централизованный обработчик (next)
            const validationError = new Error('Validation failed');
            validationError.name = 'ValidationError'; // Чтобы обработчик понял, что это 400
            validationError.details = details;
            return next(validationError);
        }

        // Если ошибок нет, заменяем данные на очищенные и провалидированные
        req[source] = value;
        next();
    };
};

module.exports = validate;