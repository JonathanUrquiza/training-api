/**
 * WorkoutService
 * Service Layer - Handles workout business logic
 */
const WorkoutRepository = require('../repositories/WorkoutRepository');
const UserRepository = require('../repositories/UserRepository');
const RoutineBuilder = require('../builders/RoutineBuilder');
const Workout = require('../entities/Workout');

class WorkoutService {
  constructor() {
    this.exerciseData = null;
    this.routineBuilder = null;
  }

  /**
   * Initialize with exercise data
   */
  setExerciseData(data) {
    this.exerciseData = data;
    this.routineBuilder = new RoutineBuilder(data);
  }

  /**
   * Generate a new workout routine
   */
  async generateWorkout(userId, duration) {
    if (!this.routineBuilder) {
      throw new Error('Exercise data not loaded');
    }

    // Get user's current level
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Generate routine
    const workout = this.routineBuilder.generateRoutine(
      userId,
      user.currentLevel,
      duration
    );

    // Save to database
    return WorkoutRepository.create(workout);
  }

  /**
   * Preview a workout without saving
   */
  previewWorkout(level, duration) {
    if (!this.routineBuilder) {
      throw new Error('Exercise data not loaded');
    }

    return this.routineBuilder.previewRoutine(level, duration);
  }

  /**
   * Complete a workout
   */
  async completeWorkout(workoutId, userId) {
    // Verify ownership
    const workout = await WorkoutRepository.findById(workoutId);
    if (!workout || workout.userId !== userId) {
      throw new Error('Workout not found');
    }

    if (workout.completed) {
      throw new Error('Workout already completed');
    }

    // Mark as completed
    await WorkoutRepository.markCompleted(workoutId);

    // Update user's workout count and level
    const user = await UserRepository.findById(userId);
    const levelResult = user.addWorkout();
    
    await UserRepository.updateLevel(
      userId,
      user.currentLevel,
      user.workoutsCompleted
    );

    return {
      workout: await WorkoutRepository.findById(workoutId),
      leveledUp: levelResult.leveledUp,
      newLevel: levelResult.newLevel,
      workoutsToNextLevel: levelResult.workoutsToNextLevel
    };
  }

  /**
   * Get user's workouts
   */
  async getUserWorkouts(userId, options = {}) {
    return WorkoutRepository.findByUserId(userId, options);
  }

  /**
   * Get workout by ID
   */
  async getWorkout(workoutId, userId) {
    const workout = await WorkoutRepository.findById(workoutId);
    
    if (!workout || workout.userId !== userId) {
      throw new Error('Workout not found');
    }
    
    return workout;
  }

  /**
   * Get workouts for calendar
   */
  async getCalendarData(userId, year, month) {
    return WorkoutRepository.getCalendarData(userId, year, month);
  }

  /**
   * Get weekly stats
   */
  async getWeeklyStats(userId, weeks = 4) {
    return WorkoutRepository.getWeeklyStats(userId, weeks);
  }

  /**
   * Get total stats
   */
  async getTotalStats(userId) {
    return WorkoutRepository.getTotalStats(userId);
  }

  /**
   * Get workouts by date range
   */
  async getByDateRange(userId, startDate, endDate) {
    return WorkoutRepository.findByDateRange(userId, startDate, endDate);
  }

  /**
   * Get workout count by level
   */
  async getCountByLevel(userId) {
    return WorkoutRepository.getCountByLevel(userId);
  }

  /**
   * Update workout notes
   */
  async updateNotes(workoutId, userId, notes) {
    const workout = await WorkoutRepository.findById(workoutId);
    
    if (!workout || workout.userId !== userId) {
      throw new Error('Workout not found');
    }

    return WorkoutRepository.update(workoutId, { notes });
  }

  /**
   * Delete workout
   */
  async deleteWorkout(workoutId, userId) {
    const workout = await WorkoutRepository.findById(workoutId);
    
    if (!workout || workout.userId !== userId) {
      throw new Error('Workout not found');
    }

    return WorkoutRepository.delete(workoutId);
  }
}

module.exports = new WorkoutService();

