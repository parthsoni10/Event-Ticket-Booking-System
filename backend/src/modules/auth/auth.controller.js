const asyncHandler = require('../../utils/asyncHandler');
const { BadRequestError } = require('../../errors/AppError');

/**
 * Authentication controller
 * @param {AuthService} authService - Auth service instance
 */
class AuthController {
  constructor(authService) {
    this.authService = authService;
  }

  /**
   * Register endpoint
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   */
  register = asyncHandler(async (req, res) => {
    const result = await this.authService.register(req.body);
    res.status(201).json(result);
  });

  /**
   * Login endpoint
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   */
  login = asyncHandler(async (req, res) => {
    const result = await this.authService.login(req.body);
    res.json(result);
  });
}

module.exports = AuthController;