// src/validators/schemas.js
const Joi = require('joi');

// Схема для создания рецепта (POST /recipes)
const createRecipeSchema = Joi.object({
    title: Joi.string().min(3).max(200).required().messages({
        'string.empty': 'Название не может быть пустым',
        'string.min': 'Название должно быть не менее 3 символов',
        'any.required': 'Поле title обязательно'
    }),
    cooking_time: Joi.number().integer().min(1).required(),
    servings_base: Joi.number().integer().min(1).required(),
    description: Joi.string().allow('', null),
    status: Joi.string().valid('draft', 'pending', 'published', 'rejected').default('draft'),
    author_id: Joi.string().uuid().required(),
    category_id: Joi.number().integer().allow(null)
}).custom((value, helpers) => {
    // Требование B2: Проверка связи двух полей.
    // Бизнес-правило: Если статус "published", то описание не должно быть пустым.
    if (value.status === 'published' && (!value.description || value.description.trim() === '')) {
        return helpers.message('Опубликованный рецепт должен иметь описание');
    }
    return value;
}).unknown(false); // Требование B4: Запрет неизвестных полей!

// Схема для обновления рецепта (PUT /recipes/:id)
const updateRecipeSchema = Joi.object({
    title: Joi.string().min(3).max(200),
    cooking_time: Joi.number().integer().min(1),
    servings_base: Joi.number().integer().min(1),
    description: Joi.string().allow('', null),
    status: Joi.string().valid('draft', 'pending', 'published', 'rejected'),
    category_id: Joi.number().integer().allow(null)
}).min(1).unknown(false); // Хотя бы одно поле для обновления

// Схема для создания пользователя (POST /users)
const createUserSchema = Joi.object({
    email: Joi.string().email().required(),
    password_hash: Joi.string().min(5).required(),
    role: Joi.string().valid('author', 'editor').default('author')
}).unknown(false);

// Схема для проверки Query-параметров пагинации (Требование B3)
const listQuerySchema = Joi.object({
    limit: Joi.number().integer().min(1).max(100).default(20),
    offset: Joi.number().integer().min(0).default(0)
}).unknown(false);

// Схема для проверки Path-параметра (ID) (Требование B3)
const idParamSchema = Joi.object({
    id: Joi.number().integer().min(1).required() // В нашей БД ID рецептов - числа
});

module.exports = {
    createRecipeSchema,
    updateRecipeSchema,
    createUserSchema,
    listQuerySchema,
    idParamSchema
};