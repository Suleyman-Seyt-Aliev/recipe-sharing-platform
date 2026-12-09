// src/services/recipeService.js
const { InvalidInputError, NotFoundError, ForbiddenError } = require('../domain/errors');

class RecipeService {
    constructor(recipeRepository) {
        this.recipeRepository = recipeRepository;
    }

    async createRecipe(data) {
        if (data.cooking_time <= 0) {
            throw new InvalidInputError('Время готовки должно быть больше нуля');
        }
        if (data.servings_base <= 0) {
            throw new InvalidInputError('Количество порций должно быть больше нуля');
        }
        if (!data.title || data.title.trim() === '') {
            throw new InvalidInputError('Название рецепта обязательно');
        }
        return await this.recipeRepository.create(data);
    }

    async getRecipeById(id) {
        const recipe = await this.recipeRepository.getById(id);
        if (!recipe) {
            throw new NotFoundError('Рецепт не найден');
        }
        return recipe;
    }

    async listRecipes(limit, offset) {
        const safeLimit = limit > 100 ? 100 : limit;
        return await this.recipeRepository.list(safeLimit, offset);
    }

    async updateRecipe(id, data, userId, userRole) {
        const existing = await this.recipeRepository.getById(id);
        if (!existing) {
            throw new NotFoundError('Рецепт для обновления не найден');
        }

        // Проверка владения: если ты не автор и не редактор, то нельзя
        if (existing.author_id !== userId && userRole !== 'editor') {
            throw new ForbiddenError('Вы можете редактировать только свои рецепты');
        }

        if (data.cooking_time <= 0 || data.servings_base <= 0) {
            throw new InvalidInputError('Неверные данные для обновления');
        }
        
        return await this.recipeRepository.update(id, data);
    }

    async deleteRecipe(id, userId, userRole) {
        const existing = await this.recipeRepository.getById(id);
        if (!existing) {
            throw new NotFoundError('Рецепт не найден');
        }

        // Проверка владения
        if (existing.author_id !== userId && userRole !== 'editor') {
            throw new ForbiddenError('Вы можете удалять только свои рецепты');
        }

        await this.recipeRepository.delete(id);
    }
}

module.exports = RecipeService;