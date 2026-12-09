// src/controllers/recipeController.js
const { toRecipeResponse } = require('../dtos');

class RecipeController {
    constructor(recipeService) {
        this.recipeService = recipeService;
    }

    create = async (req, res, next) => {
        try {
            // В целях безопасности ID автора берем из токена (req.user.id),
            // а не из тела запроса (чтобы нельзя было подделать автора)
            req.body.author_id = req.user.id; 
            
            const recipe = await this.recipeService.createRecipe(req.body);
            res.status(201)
               .location(`/api/v1/recipes/${recipe.id}`)
               .json(toRecipeResponse(recipe));
        } catch (err) {
            next(err);
        }
    };

    getById = async (req, res, next) => {
        try {
            const recipe = await this.recipeService.getRecipeById(req.params.id);
            res.status(200).json(toRecipeResponse(recipe));
        } catch (err) {
            next(err);
        }
    };

    list = async (req, res, next) => {
        try {
            const limit = parseInt(req.query.limit) || 20;
            const offset = parseInt(req.query.offset) || 0;
            const recipes = await this.recipeService.listRecipes(limit, offset);
            res.status(200).json(recipes.map(toRecipeResponse));
        } catch (err) {
            next(err);
        }
    };

    update = async (req, res, next) => {
        try {
            const recipe = await this.recipeService.updateRecipe(
                req.params.id, 
                req.body, 
                req.user.id,   // Передаем ID текущего юзера
                req.user.role  // Передаем его роль
            );
            res.status(200).json(toRecipeResponse(recipe));
        } catch (err) {
            next(err);
        }
    };

    delete = async (req, res, next) => {
        try {
            await this.recipeService.deleteRecipe(
                req.params.id, 
                req.user.id, 
                req.user.role
            );
            res.status(204).send();
        } catch (err) {
            next(err);
        }
    };
}

module.exports = RecipeController;