// src/services/service.test.js
const RecipeService = require('./recipeService');
const UserService = require('./userService');
const { InvalidInputError, NotFoundError, AlreadyExistsError } = require('../domain/errors');

// Создаем "заглушки" (mocks) для репозиториев
const mockRecipeRepo = {
    create: jest.fn(),
    getById: jest.fn(),
    list: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
};

const mockUserRepo = {
    create: jest.fn(),
    getById: jest.fn(),
    getByEmail: jest.fn(),
    delete: jest.fn(),
};

describe('Тестирование бизнес-логики (Service Layer)', () => {
    let recipeService;
    let userService;

    beforeEach(() => {
        jest.clearAllMocks();
        recipeService = new RecipeService(mockRecipeRepo);
        userService = new UserService(mockUserRepo);
    });

    // --- ТЕСТЫ РЕЦЕПТОВ ---
    test('1. Успешное создание рецепта', async () => {
        const validData = { title: 'Борщ', cooking_time: 60, servings_base: 4 };
        mockRecipeRepo.create.mockResolvedValue({ id: 1, ...validData });

        const result = await recipeService.createRecipe(validData);
        
        expect(result.id).toBe(1);
        expect(mockRecipeRepo.create).toHaveBeenCalledTimes(1);
    });

    test('2. Ошибка при создании рецепта с отрицательным временем', async () => {
        const invalidData = { title: 'Борщ', cooking_time: -10, servings_base: 4 };

        await expect(recipeService.createRecipe(invalidData)).rejects.toThrow(InvalidInputError);
        expect(mockRecipeRepo.create).not.toHaveBeenCalled();
    });

    // --- ТЕСТЫ ПОЛЬЗОВАТЕЛЕЙ (Обновлены для ЛР9) ---
    test('3. Успешная регистрация пользователя (хэширование пароля)', async () => {
        const validData = { email: 'test@test.com', password: 'password123' };
        
        // Репозиторий говорит, что такого email еще нет
        mockUserRepo.getByEmail.mockResolvedValue(null); 
        // Репозиторий успешно создает пользователя
        mockUserRepo.create.mockResolvedValue({ id: 1, email: validData.email, role: 'author' });

        const result = await userService.register(validData);
        
        expect(result.id).toBe(1);
        expect(result.email).toBe('test@test.com');
        // Проверяем, что метод create был вызван (и пароль был хэширован)
        expect(mockUserRepo.create).toHaveBeenCalledTimes(1);
        
        // Убеждаемся, что в базу ушел ХЭШ, а не чистый пароль
        const passedData = mockUserRepo.create.mock.calls[0][0];
        expect(passedData.password_hash).not.toBe('password123');
    });

    test('4. Ошибка регистрации, если email уже занят', async () => {
        const validData = { email: 'test@test.com', password: 'password123' };
        
        // Репозиторий говорит, что пользователь с таким email уже есть
        mockUserRepo.getByEmail.mockResolvedValue({ id: 1, email: validData.email }); 

        await expect(userService.register(validData)).rejects.toThrow(AlreadyExistsError);
        expect(mockUserRepo.create).not.toHaveBeenCalled();
    });

    test('5. Получение несуществующего рецепта возвращает NotFoundError', async () => {
        mockRecipeRepo.getById.mockResolvedValue(null);

        await expect(recipeService.getRecipeById(999)).rejects.toThrow(NotFoundError);
    });
});