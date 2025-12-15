/**
 * Workout Entity
 * Domain object representing a training session
 */
class Workout {
  constructor({
    id = null,
    userId,
    date,
    level,
    duration,
    exercises = [],
    completed = false,
    notes = '',
    createdAt = new Date(),
    updatedAt = new Date()
  }) {
    this.id = id;
    this.userId = userId;
    this.date = date instanceof Date ? date : new Date(date);
    this.level = level;
    this.duration = duration;
    this.exercises = exercises;
    this.completed = completed;
    this.notes = notes;
    this.createdAt = createdAt instanceof Date ? createdAt : new Date(createdAt);
    this.updatedAt = updatedAt instanceof Date ? updatedAt : new Date(updatedAt);
  }

  /**
   * Validate workout data
   */
  validate() {
    const errors = [];

    if (!this.userId) {
      errors.push('User ID is required');
    }

    if (!this.date) {
      errors.push('Date is required');
    }

    if (!['Principiante', 'Intermedio', 'Avanzado'].includes(this.level)) {
      errors.push('Invalid level');
    }

    if (!this.duration || this.duration < 15 || this.duration > 180) {
      errors.push('Duration must be between 15 and 180 minutes');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Mark workout as completed
   */
  complete() {
    this.completed = true;
    this.updatedAt = new Date();
    return this;
  }

  /**
   * Convert to plain object for database
   */
  toDatabase() {
    return {
      id: this.id,
      user_id: this.userId,
      date: this.date.toISOString(),
      level: this.level,
      duration: this.duration,
      exercises: JSON.stringify(this.exercises),
      completed: this.completed,
      notes: this.notes,
      created_at: this.createdAt.toISOString(),
      updated_at: this.updatedAt.toISOString()
    };
  }

  /**
   * Create from database row
   */
  static fromDatabase(row) {
    if (!row) return null;
    
    return new Workout({
      id: row.id,
      userId: row.user_id,
      date: row.date,
      level: row.level,
      duration: row.duration,
      exercises: typeof row.exercises === 'string' ? JSON.parse(row.exercises) : row.exercises,
      completed: row.completed,
      notes: row.notes,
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
      date: this.date.toISOString(),
      level: this.level,
      duration: this.duration,
      exercises: this.exercises,
      completed: this.completed,
      notes: this.notes,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString()
    };
  }
}

module.exports = Workout;

