/**
 * User Entity
 * Domain object representing a user
 */
const bcrypt = require('bcryptjs');

class User {
  constructor({
    id = null,
    email,
    password,
    name,
    currentLevel = 'Principiante',
    workoutsCompleted = 0,
    createdAt = new Date(),
    updatedAt = new Date()
  }) {
    this.id = id;
    this.email = email;
    this.password = password;
    this.name = name;
    this.currentLevel = currentLevel;
    this.workoutsCompleted = workoutsCompleted;
    this.createdAt = createdAt instanceof Date ? createdAt : new Date(createdAt);
    this.updatedAt = updatedAt instanceof Date ? updatedAt : new Date(updatedAt);
  }

  /**
   * Valid levels
   */
  static get LEVELS() {
    return ['Principiante', 'Intermedio', 'Avanzado'];
  }

  /**
   * Workouts required to level up
   */
  static get WORKOUTS_PER_LEVEL() {
    return 8;
  }

  /**
   * Validate user data
   */
  validate() {
    const errors = [];

    if (!this.email || !this.isValidEmail(this.email)) {
      errors.push('Valid email is required');
    }

    if (!this.name || this.name.trim().length < 2) {
      errors.push('Name must be at least 2 characters');
    }

    if (this.password && this.password.length < 6) {
      errors.push('Password must be at least 6 characters');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Check if email is valid
   */
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Hash password
   */
  async hashPassword() {
    if (this.password && !this.password.startsWith('$2')) {
      this.password = await bcrypt.hash(this.password, 10);
    }
    return this;
  }

  /**
   * Verify password
   */
  async verifyPassword(plainPassword) {
    return bcrypt.compare(plainPassword, this.password);
  }

  /**
   * Add completed workout and update level if necessary
   */
  addWorkout() {
    this.workoutsCompleted++;
    this.updatedAt = new Date();
    
    const currentLevelIndex = User.LEVELS.indexOf(this.currentLevel);
    const workoutsInCurrentLevel = this.workoutsCompleted % User.WORKOUTS_PER_LEVEL;
    const totalLevelUps = Math.floor(this.workoutsCompleted / User.WORKOUTS_PER_LEVEL);
    
    // Calculate new level (cycles through levels)
    const newLevelIndex = totalLevelUps % User.LEVELS.length;
    this.currentLevel = User.LEVELS[newLevelIndex];
    
    return {
      leveledUp: currentLevelIndex !== newLevelIndex,
      newLevel: this.currentLevel,
      workoutsInLevel: workoutsInCurrentLevel,
      workoutsToNextLevel: User.WORKOUTS_PER_LEVEL - workoutsInCurrentLevel
    };
  }

  /**
   * Get progress to next level
   */
  getLevelProgress() {
    const workoutsInLevel = this.workoutsCompleted % User.WORKOUTS_PER_LEVEL;
    return {
      current: workoutsInLevel,
      required: User.WORKOUTS_PER_LEVEL,
      percentage: Math.round((workoutsInLevel / User.WORKOUTS_PER_LEVEL) * 100)
    };
  }

  /**
   * Convert to database format
   */
  toDatabase() {
    return {
      id: this.id,
      email: this.email.toLowerCase(),
      password: this.password,
      name: this.name,
      current_level: this.currentLevel,
      workouts_completed: this.workoutsCompleted,
      created_at: this.createdAt.toISOString(),
      updated_at: this.updatedAt.toISOString()
    };
  }

  /**
   * Create from database row
   */
  static fromDatabase(row) {
    if (!row) return null;
    
    return new User({
      id: row.id,
      email: row.email,
      password: row.password,
      name: row.name,
      currentLevel: row.current_level,
      workoutsCompleted: row.workouts_completed,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    });
  }

  /**
   * Convert to JSON for API response (excludes password)
   */
  toJSON() {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      currentLevel: this.currentLevel,
      workoutsCompleted: this.workoutsCompleted,
      levelProgress: this.getLevelProgress(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString()
    };
  }
}

module.exports = User;

