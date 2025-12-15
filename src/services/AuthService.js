/**
 * AuthService
 * Service Layer - Handles authentication business logic
 */
const jwt = require('jsonwebtoken');
const UserRepository = require('../repositories/UserRepository');
const User = require('../entities/User');
const environment = require('../config/environment');

class AuthService {
  /**
   * Register a new user
   */
  async register(userData) {
    // Check if email already exists
    const existingUser = await UserRepository.findByEmail(userData.email);
    if (existingUser) {
      throw new Error('Email already registered');
    }

    // Create and validate user entity
    const user = new User(userData);
    const validation = user.validate();
    
    if (!validation.isValid) {
      throw new Error(validation.errors.join(', '));
    }

    // Hash password
    await user.hashPassword();

    // Save to database
    const savedUser = await UserRepository.create(user);

    // Generate token
    const token = this.generateToken(savedUser);

    return {
      user: savedUser.toJSON(),
      token
    };
  }

  /**
   * Login user
   */
  async login(email, password) {
    // Find user by email
    const user = await UserRepository.findByEmail(email);
    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Verify password
    const isValid = await user.verifyPassword(password);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    // Generate token
    const token = this.generateToken(user);

    return {
      user: user.toJSON(),
      token
    };
  }

  /**
   * Generate JWT token
   */
  generateToken(user) {
    return jwt.sign(
      { 
        userId: user.id, 
        email: user.email 
      },
      environment.jwtSecret,
      { expiresIn: environment.jwtExpiresIn }
    );
  }

  /**
   * Verify JWT token
   */
  verifyToken(token) {
    try {
      return jwt.verify(token, environment.jwtSecret);
    } catch (error) {
      throw new Error('Invalid token');
    }
  }

  /**
   * Get user from token
   */
  async getUserFromToken(token) {
    const decoded = this.verifyToken(token);
    const user = await UserRepository.findById(decoded.userId);
    
    if (!user) {
      throw new Error('User not found');
    }
    
    return user;
  }

  /**
   * Refresh token
   */
  async refreshToken(oldToken) {
    const user = await this.getUserFromToken(oldToken);
    return this.generateToken(user);
  }

  /**
   * Update user profile
   */
  async updateProfile(userId, updates) {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Check email uniqueness if being updated
    if (updates.email && updates.email !== user.email) {
      const emailExists = await UserRepository.emailExists(updates.email, userId);
      if (emailExists) {
        throw new Error('Email already in use');
      }
    }

    // Hash password if being updated
    if (updates.password) {
      const tempUser = new User({ password: updates.password });
      await tempUser.hashPassword();
      updates.password = tempUser.password;
    }

    return UserRepository.update(userId, updates);
  }

  /**
   * Change password
   */
  async changePassword(userId, currentPassword, newPassword) {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Verify current password
    const isValid = await user.verifyPassword(currentPassword);
    if (!isValid) {
      throw new Error('Current password is incorrect');
    }

    // Hash and update new password
    const tempUser = new User({ password: newPassword });
    await tempUser.hashPassword();

    return UserRepository.update(userId, { password: tempUser.password });
  }
}

module.exports = new AuthService();

