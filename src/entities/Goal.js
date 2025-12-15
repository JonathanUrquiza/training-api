/**
 * Goal Entity
 * Domain object representing a user's fitness goal
 */
class Goal {
  constructor({
    id = null,
    userId,
    description,
    type,
    targetValue,
    currentValue = 0,
    deadline = null,
    completed = false,
    createdAt = new Date(),
    updatedAt = new Date()
  }) {
    this.id = id;
    this.userId = userId;
    this.description = description;
    this.type = type;
    this.targetValue = targetValue;
    this.currentValue = currentValue;
    this.deadline = deadline ? (deadline instanceof Date ? deadline : new Date(deadline)) : null;
    this.completed = completed;
    this.createdAt = createdAt instanceof Date ? createdAt : new Date(createdAt);
    this.updatedAt = updatedAt instanceof Date ? updatedAt : new Date(updatedAt);
  }

  /**
   * Valid goal types
   */
  static get TYPES() {
    return ['weight', 'reps', 'time', 'workouts', 'custom'];
  }

  /**
   * Validate goal data
   */
  validate() {
    const errors = [];

    if (!this.userId) {
      errors.push('User ID is required');
    }

    if (!this.description || this.description.trim().length < 3) {
      errors.push('Description must be at least 3 characters');
    }

    if (!Goal.TYPES.includes(this.type)) {
      errors.push(`Invalid type. Must be one of: ${Goal.TYPES.join(', ')}`);
    }

    if (typeof this.targetValue !== 'number' || this.targetValue <= 0) {
      errors.push('Target value must be a positive number');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Calculate progress percentage
   */
  getProgress() {
    if (this.targetValue === 0) return 0;
    const progress = (this.currentValue / this.targetValue) * 100;
    return Math.min(100, Math.round(progress * 10) / 10);
  }

  /**
   * Update current value
   */
  updateProgress(value) {
    this.currentValue = value;
    this.updatedAt = new Date();
    
    if (this.currentValue >= this.targetValue) {
      this.completed = true;
    }
    
    return this;
  }

  /**
   * Check if goal is overdue
   */
  isOverdue() {
    if (!this.deadline) return false;
    return new Date() > this.deadline && !this.completed;
  }

  /**
   * Convert to database format
   */
  toDatabase() {
    return {
      id: this.id,
      user_id: this.userId,
      description: this.description,
      type: this.type,
      target_value: this.targetValue,
      current_value: this.currentValue,
      deadline: this.deadline ? this.deadline.toISOString() : null,
      completed: this.completed,
      created_at: this.createdAt.toISOString(),
      updated_at: this.updatedAt.toISOString()
    };
  }

  /**
   * Create from database row
   */
  static fromDatabase(row) {
    if (!row) return null;
    
    return new Goal({
      id: row.id,
      userId: row.user_id,
      description: row.description,
      type: row.type,
      targetValue: parseFloat(row.target_value),
      currentValue: parseFloat(row.current_value),
      deadline: row.deadline,
      completed: row.completed,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    });
  }

  /**
   * Convert to JSON for API response
   */
  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      description: this.description,
      type: this.type,
      targetValue: this.targetValue,
      currentValue: this.currentValue,
      progress: this.getProgress(),
      deadline: this.deadline ? this.deadline.toISOString() : null,
      completed: this.completed,
      isOverdue: this.isOverdue(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString()
    };
  }
}

module.exports = Goal;

