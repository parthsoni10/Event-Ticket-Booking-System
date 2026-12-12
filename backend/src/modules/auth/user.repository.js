const { prisma } = require('../../config/db');

/**
 * User repository for database operations
 */
class UserRepository {
  constructor(db = null) {
    this.db = db || prisma;
  }

  /**
   * Creates a new user
   * @param {Object} data - User data
   * @returns {Promise<Object>} Created user
   */
  async create(data) {
    return this.db.user.create({ data });
  }

  /**
   * Finds a user by email
   * @param {string} email - User email
   * @returns {Promise<Object|null>} User or null
   */
  async findByEmail(email) {
    return this.db.user.findUnique({ where: { email } });
  }

  /**
   * Finds a user by ID
   * @param {string} id - User ID
   * @returns {Promise<Object|null>} User or null
   */
  async findById(id) {
    return this.db.user.findUnique({ where: { id } });
  }

  /**
   * Updates a user
   * @param {string} id - User ID
   * @param {Object} data - Data to update
   * @returns {Promise<Object>} Updated user
   */
  async update(id, data) {
    return this.db.user.update({ where: { id }, data });
  }
}

module.exports = UserRepository;