/**
 * Authentication Middleware
 * Validates JWT tokens and attaches user to request
 */
const AuthService = require('../services/AuthService');

const authMiddleware = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'No token provided'
      });
    }

    const token = authHeader.split(' ')[1];

    // Verify token and get user
    const user = await AuthService.getUserFromToken(token);
    
    // Attach user to request
    req.user = user;
    req.userId = user.id;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: 'Invalid or expired token'
    });
  }
};

/**
 * Optional auth - doesn't fail if no token, but attaches user if valid
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const user = await AuthService.getUserFromToken(token);
      req.user = user;
      req.userId = user.id;
    }
  } catch (error) {
    // Ignore errors for optional auth
  }
  
  next();
};

module.exports = { authMiddleware, optionalAuth };

