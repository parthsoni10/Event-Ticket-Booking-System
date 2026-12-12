const express = require('express');
const validate = require('../../middleware/validate');
const { registerSchema, loginSchema } = require('./auth.schemas');

/**
 * Creates auth routes
 * @param {AuthController} authController - Auth controller instance
 * @returns {Router} Express router
 */
function createAuthRoutes(authController) {
  const router = express.Router();

  router.post('/register', validate(registerSchema), authController.register);
  router.post('/login', validate(loginSchema), authController.login);

  return router;
}

module.exports = createAuthRoutes;