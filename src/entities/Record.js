/**
 * Record Entity (Personal Records / PRs)
 * Domain object representing a user's personal best
 */
class Record {
  constructor({
    id = null,
    userId,
    exercise,
    type,
    value,
    notes = '',
    isPR = false,
    date = new Date(),
    createdAt = new Date(),
    updatedAt = new Date()
  }) {
    this.id = id;
    this.userId = userId;
    this.exercise = exercise;
    this.type = type;
    this.value = value;
    this.notes = notes;
    this.isPR = isPR;
    this.date = date instanceof Date ? date : new Date(date);
    this.createdAt = createdAt instanceof Date ? createdAt : new Date(createdAt);
    this.updatedAt = updatedAt instanceof Date ? updatedAt : new Date(updatedAt);
  }

  /**
   * Valid record types
   */
  static get TYPES() {
    return ['weight', 'reps', 'time', 'distance'];
  }

  /**
   * Get unit for record type
   */
  static getUnit(type) {
    const units = {
      weight: 'kg',
      reps: 'reps',
      time: 's',
      distance: 'm'
    };
    return units[type] || '';
  }

  /**
   * Validate record data
   */
  validate() {
    const errors = [];

    if (!this.userId) {
      errors.push('User ID is required');
    }

    if (!this.exercise || this.exercise.trim().length < 2) {
      errors.push('Exercise name must be at least 2 characters');
    }

    if (!Record.TYPES.includes(this.type)) {
      errors.push(`Invalid type. Must be one of: ${Record.TYPES.join(', ')}`);
    }

    if (typeof this.value !== 'number' || this.value < 0) {
      errors.push('Value must be a non-negative number');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Compare with another record to determine if this is better
   * For time records, lower is better (sprints, etc.)
   * For other records, higher is better
   */
  isBetterThan(otherRecord) {
    if (!otherRecord) return true;
    
    if (this.type === 'time') {
      return this.value < otherRecord.value;
    }
    return this.value > otherRecord.value;
  }

  /**
   * Calculate improvement from previous record
   */
  getImprovement(previousRecord) {
    if (!previousRecord) return null;
    
    const diff = this.value - previousRecord.value;
    return {
      absolute: diff,
      percentage: ((diff / previousRecord.value) * 100).toFixed(1),
      isPositive: this.type === 'time' ? diff < 0 : diff > 0
    };
  }

  /**
   * Convert to database format
   */
  toDatabase() {
    return {
      id: this.id,
      user_id: this.userId,
      exercise: this.exercise,
      type: this.type,
      value: this.value,
      notes: this.notes,
      is_pr: this.isPR,
      date: this.date.toISOString(),
      created_at: this.createdAt.toISOString(),
      updated_at: this.updatedAt.toISOString()
    };
  }

  /**
   * Create from database row
   */
  static fromDatabase(row) {
    if (!row) return null;
    
    return new Record({
      id: row.id,
      userId: row.user_id,
      exercise: row.exercise,
      type: row.type,
      value: parseFloat(row.value),
      notes: row.notes,
      isPR: row.is_pr,
      date: row.date,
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
      exercise: this.exercise,
      type: this.type,
      value: this.value,
      unit: Record.getUnit(this.type),
      notes: this.notes,
      isPR: this.isPR,
      date: this.date.toISOString(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString()
    };
  }
}

module.exports = Record;

