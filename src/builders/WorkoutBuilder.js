/**
 * WorkoutBuilder
 * Builder Pattern - Constructs complex Workout objects step by step
 * 
 * This pattern is useful for creating workout routines with multiple
 * configurable blocks and exercises.
 */
const Workout = require('../entities/Workout');

class WorkoutBuilder {
  constructor() {
    this.reset();
  }

  /**
   * Reset builder to initial state
   */
  reset() {
    this.workout = {
      userId: null,
      date: new Date(),
      level: 'Principiante',
      duration: 60,
      exercises: [],
      notes: ''
    };
    return this;
  }

  /**
   * Set user ID
   */
  forUser(userId) {
    this.workout.userId = userId;
    return this;
  }

  /**
   * Set workout date
   */
  onDate(date) {
    this.workout.date = date instanceof Date ? date : new Date(date);
    return this;
  }

  /**
   * Set workout level
   */
  atLevel(level) {
    if (!['Principiante', 'Intermedio', 'Avanzado'].includes(level)) {
      throw new Error('Invalid level');
    }
    this.workout.level = level;
    return this;
  }

  /**
   * Set total duration in minutes
   */
  withDuration(minutes) {
    if (minutes < 15 || minutes > 180) {
      throw new Error('Duration must be between 15 and 180 minutes');
    }
    this.workout.duration = minutes;
    return this;
  }

  /**
   * Add a block of exercises
   */
  addBlock(blockName, exercises, duration) {
    this.workout.exercises.push({
      block: blockName,
      duration,
      exercises: exercises.map((ex, index) => ({
        ...ex,
        order: index + 1,
        completed: false
      }))
    });
    return this;
  }

  /**
   * Add warmup block
   */
  addWarmup(exercises, duration = 10) {
    return this.addBlock('Calentamiento', exercises, duration);
  }

  /**
   * Add calisthenics block
   */
  addCalistenia(exercises, duration = 15) {
    return this.addBlock('Calistenia', exercises, duration);
  }

  /**
   * Add gymnastics block
   */
  addGimnastic(exercises, duration = 15) {
    return this.addBlock('Gimnástico', exercises, duration);
  }

  /**
   * Add Olympic lifting block
   */
  addOly(exercises, duration = 15) {
    return this.addBlock('Levantamiento Olímpico', exercises, duration);
  }

  /**
   * Add weight training block
   */
  addMusculacion(exercises, duration = 15) {
    return this.addBlock('Musculación', exercises, duration);
  }

  /**
   * Add cardio block
   */
  addCardio(exercises, duration = 15) {
    return this.addBlock('Cardio', exercises, duration);
  }

  /**
   * Add CrossFit block
   */
  addCrossfit(exercises, duration = 15) {
    return this.addBlock('CrossFit', exercises, duration);
  }

  /**
   * Add notes to the workout
   */
  withNotes(notes) {
    this.workout.notes = notes;
    return this;
  }

  /**
   * Build the final Workout entity
   */
  build() {
    const workout = new Workout(this.workout);
    
    const validation = workout.validate();
    if (!validation.isValid) {
      throw new Error(`Invalid workout: ${validation.errors.join(', ')}`);
    }
    
    this.reset();
    return workout;
  }

  /**
   * Build without validation (for testing)
   */
  buildUnsafe() {
    const workout = new Workout(this.workout);
    this.reset();
    return workout;
  }
}

module.exports = WorkoutBuilder;

