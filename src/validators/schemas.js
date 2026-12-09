// src/validators/schemas.js
const Joi = require('joi');

// Схемы для рецептов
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
    if (value.status === 'published' && (!value.description || value.description.trim() === '')) {
        return helpers.message('Опубликованный рецепт должен иметь описание');
    }
    return value;
}).unknown(false);

const updateRecipeSchema = Joi.object({
    title: Joi.string().min(3).max(200),
    cooking_time: Joi.number().integer().min(1),
    servings_base: Joi.number().integer().min(1),
    description: Joi.string().allow('', null),
    status: Joi.string().valid('draft', 'pending', 'published', 'rejected'),
    category_id: Joi.number().integer().allow(null)
}).min(1).unknown(false);

const listQuerySchema = Joi.object({
    limit: Joi.number().integer().min(1).max(100).default(20),
    offset: Joi.number().integer().min(0).default(0)
}).unknown(false);

const idParamSchema = Joi.object({
    id: Joi.number().integer().min(1).required()
});

// НОВЫЕ Схемы для аутентификации (ЛР 9)
const registerSchema = Joi.object({
    email: Joi.string().email().required().messages({
        'string.email': 'Некорректный формат email'
    }),
    password: Joi.string().min(8).max(72).required().messages({
        'string.min': 'Пароль должен быть не менее 8 символов',
        'any.required': 'Пароль обязателен'
    })
}).unknown(false);

const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
}).unknown(false);

module.exports = {
    createRecipeSchema,
    updateRecipeSchema,
    listQuerySchema,
    idParamSchema,
    registerSchema,
    loginSchema
};