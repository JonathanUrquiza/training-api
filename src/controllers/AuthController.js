/**
 * AuthController
 * Handles authentication HTTP requests
 */
const AuthService = require('../services/AuthService');
const { asyncHandler } = require('../middlewares/errorMiddleware');

class AuthController {
  /**
   * Register new user
   * POST /api/auth/register
   */
  register = asyncHandler(async (req, res) => {
    const { email, password, name } = req.body;

    const result = await AuthService.register({ email, password, name });

    res.status(201).json({
      success: true,
      data: result
    });
  });

  /**
   * Login user
   * POST /api/auth/login
   */
  login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const result = await AuthService.login(email, password);

    res.json({
      success: true,
      data: result
    });
  });

  /**
   * Get current user
   * GET /api/auth/me
   */
  getMe = asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: { user: req.user.toJSON() }
    });
  });

  /**
   * Refresh token
   * POST /api/auth/refresh
   */
  refreshToken = asyncHandler(async (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader.split(' ')[1];

    const newToken = await AuthService.refreshToken(token);

    res.json({
      success: true,
      data: { token: newToken }
    });
  });

  /**
   * Update profile
   * PUT /api/auth/profile
   */
  updateProfile = asyncHandler(async (req, res) => {
    const { name, email } = req.body;

    const user = await AuthService.updateProfile(req.userId, { name, email });

    res.json({
      success: true,
      data: { user: user.toJSON() }
    });
  });

  /**
   * Change password
   * PUT /api/auth/password
   */
  changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    await AuthService.changePassword(req.userId, currentPassword, newPassword);

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  });
}

module.exports = new AuthController();

