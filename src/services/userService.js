// src/services/userService.js
const bcrypt = require('bcryptjs');
const { InvalidInputError, NotFoundError, AlreadyExistsError } = require('../domain/errors');
const { generateToken } = require('../utils/jwt');

class UserService {
    constructor(userRepository) {
        this.userRepository = userRepository;
    }

    async register(data) {
        // Проверяем, есть ли уже такой email
        try {
            const existingUser = await this.userRepository.getByEmail(data.email);
            if (existingUser) {
                throw new AlreadyExistsError('Email уже зарегистрирован');
            }
        } catch (err) {
            // ВАЖНО: Если база говорит "не найдено", значит email свободен. Это нормально!
            // Пропускаем эту ошибку и идем дальше.
            if (!(err instanceof NotFoundError)) {
                throw err; // Пробрасываем другие ошибки (например, ошибку соединения с БД)
            }
        }

        // Хэшируем пароль (10 - сложность соли)
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(data.password, salt);

        // Сохраняем в базу
        return await this.userRepository.create({
            email: data.email,
            password_hash: passwordHash,
            role: data.role || 'author'
        });
    }

    async login(email, password) {
        // Ищем пользователя по email
        const user = await this.userRepository.getByEmail(email);
        
        // Для безопасности мы не говорим, что именно неверно (email или пароль)
        if (!user) {
            throw new InvalidInputError('Invalid email or password');
        }

        // Проверяем пароль
        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordValid) {
            throw new InvalidInputError('Invalid email or password');
        }

        // Генерируем токен
        const token = generateToken(user.id, user.role);

        return { 
            accessToken: token, 
            tokenType: 'Bearer', 
            expiresIn: 3600 
        };
    }

    async getUserById(id) {
        const user = await this.userRepository.getById(id);
        if (!user) throw new NotFoundError('Пользователь не найден');
        return user;
    }
}

module.exports = UserService;