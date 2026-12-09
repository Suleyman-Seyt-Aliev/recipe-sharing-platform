// src/controllers/userController.js
const { toUserResponse } = require('../dtos');

class UserController {
    constructor(userService) {
        this.userService = userService;
    }

    // Регистрация (Заменяет старый create)
    register = async (req, res, next) => {
        try {
            const user = await this.userService.register(req.body);
            res.status(201)
               .location(`/api/v1/users/${user.id}`)
               .json(toUserResponse(user));
        } catch (err) {
            next(err);
        }
    };

    // Логин
    login = async (req, res, next) => {
        try {
            const { email, password } = req.body;
            const authData = await this.userService.login(email, password);
            res.status(200).json(authData);
        } catch (err) {
            next(err);
        }
    };

    getById = async (req, res, next) => {
        try {
            const user = await this.userService.getUserById(req.params.id);
            res.status(200).json(toUserResponse(user));
        } catch (err) {
            next(err);
        }
    };
}

module.exports = UserController;