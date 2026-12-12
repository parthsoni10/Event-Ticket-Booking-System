const { hashPassword, comparePassword } = require('../../utils/password');
const { generateToken } = require('../../utils/jwt');
const { ConflictError, UnauthorizedError } = require('../../errors/AppError');

/**
 * Authentication service
 * @param {UserRepository} userRepository - User repository instance
 */
class AuthService {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  /**
   * Registers a new user
   * @param {Object} data - Registration data
   * @returns {Promise<Object>} User and token
   */
  async register(data) {
    const { name, email, password } = data;

    // Check if email already exists
    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      throw new ConflictError('Email already registered');
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user
    const user = await this.userRepository.create({
      name,
      email,
      passwordHash,
      role: 'USER' // Public registration always creates USER
    });

    // Generate token
    const token = generateToken(user);

    // Return user without password hash
    const userWithoutPassword = { ...user };
    delete userWithoutPassword.passwordHash;
    return { user: userWithoutPassword, token };
  }

  /**
   * Logs in a user
   * @param {Object} data - Login data
   * @returns {Promise<Object>} User and token
   */
  async login(data) {
    const { email, password } = data;

    // Find user by email
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // Verify password
    const isValid = await comparePassword(password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // Generate token
    const token = generateToken(user);

    // Return user without password hash
    const userWithoutPassword = { ...user };
    delete userWithoutPassword.passwordHash;
    return { user: userWithoutPassword, token };
  }
}

module.exports = AuthService;