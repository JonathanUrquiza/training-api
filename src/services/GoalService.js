/**
 * GoalService
 * Service Layer - Handles goal business logic
 */
const GoalRepository = require('../repositories/GoalRepository');
const Goal = require('../entities/Goal');

class GoalService {
  /**
   * Create a new goal
   */
  async createGoal(goalData) {
    const goal = new Goal(goalData);
    
    const validation = goal.validate();
    if (!validation.isValid) {
      throw new Error(validation.errors.join(', '));
    }

    return GoalRepository.create(goal);
  }

  /**
   * Get user's goals
   */
  async getUserGoals(userId, filter = 'all') {
    switch (filter) {
      case 'active':
        return GoalRepository.findActive(userId);
      case 'completed':
        return GoalRepository.findCompleted(userId);
      case 'overdue':
        return GoalRepository.findOverdue(userId);
      default:
        return GoalRepository.findByUserId(userId);
    }
  }

  /**
   * Get goal by ID
   */
  async getGoal(goalId, userId) {
    const goal = await GoalRepository.findById(goalId);
    
    if (!goal || goal.userId !== userId) {
      throw new Error('Goal not found');
    }
    
    return goal;
  }

  /**
   * Update goal progress
   */
  async updateProgress(goalId, userId, currentValue) {
    const goal = await GoalRepository.findById(goalId);
    
    if (!goal || goal.userId !== userId) {
      throw new Error('Goal not found');
    }

    const updatedGoal = await GoalRepository.updateProgress(goalId, currentValue);

    return {
      goal: updatedGoal,
      justCompleted: !goal.completed && updatedGoal.completed
    };
  }

  /**
   * Update goal
   */
  async updateGoal(goalId, userId, updates) {
    const goal = await GoalRepository.findById(goalId);
    
    if (!goal || goal.userId !== userId) {
      throw new Error('Goal not found');
    }

    // Validate updates
    const testGoal = new Goal({ ...goal, ...updates });
    const validation = testGoal.validate();
    
    if (!validation.isValid) {
      throw new Error(validation.errors.join(', '));
    }

    return GoalRepository.update(goalId, updates);
  }

  /**
   * Delete goal
   */
  async deleteGoal(goalId, userId) {
    const goal = await GoalRepository.findById(goalId);
    
    if (!goal || goal.userId !== userId) {
      throw new Error('Goal not found');
    }

    return GoalRepository.delete(goalId);
  }

  /**
   * Get goal statistics
   */
  async getStats(userId) {
    return GoalRepository.getStats(userId);
  }

  /**
   * Mark goal as completed manually
   */
  async markCompleted(goalId, userId) {
    const goal = await GoalRepository.findById(goalId);
    
    if (!goal || goal.userId !== userId) {
      throw new Error('Goal not found');
    }

    return GoalRepository.update(goalId, {
      completed: true,
      current_value: goal.targetValue
    });
  }

  /**
   * Get goals by type
   */
  async getByType(userId, type) {
    return GoalRepository.findByType(userId, type);
  }
}

module.exports = new GoalService();

