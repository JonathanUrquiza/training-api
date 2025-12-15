/**
 * RecordService
 * Service Layer - Handles personal records (PRs) business logic
 */
const RecordRepository = require('../repositories/RecordRepository');
const Record = require('../entities/Record');

class RecordService {
  /**
   * Create a new record (with automatic PR detection)
   */
  async createRecord(recordData) {
    const record = new Record(recordData);
    
    const validation = record.validate();
    if (!validation.isValid) {
      throw new Error(validation.errors.join(', '));
    }

    // Check if this would be a PR
    const bestRecord = await RecordRepository.findBestRecord(
      recordData.userId,
      recordData.exercise,
      recordData.type
    );

    const isPR = record.isBetterThan(bestRecord);
    record.isPR = isPR;

    const savedRecord = await RecordRepository.create(record);

    return {
      record: savedRecord,
      isPR,
      previousBest: bestRecord ? bestRecord.value : null,
      improvement: bestRecord ? record.getImprovement(bestRecord) : null
    };
  }

  /**
   * Get all PRs for a user
   */
  async getUserPRs(userId, type = null) {
    return RecordRepository.findAllPRs(userId, type);
  }

  /**
   * Get all records for a user
   */
  async getUserRecords(userId, options = {}) {
    const { type, orderBy = 'date', orderDir = 'DESC' } = options;
    
    if (type) {
      return RecordRepository.findByType(userId, type);
    }
    
    return RecordRepository.findByUserId(userId, { orderBy, orderDir });
  }

  /**
   * Get exercise history
   */
  async getExerciseHistory(userId, exercise, type) {
    const history = await RecordRepository.findExerciseHistory(userId, exercise, type);
    const best = await RecordRepository.findBestRecord(userId, exercise, type);

    return {
      history,
      bestRecord: best,
      totalEntries: history.length
    };
  }

  /**
   * Get record by ID
   */
  async getRecord(recordId, userId) {
    const record = await RecordRepository.findById(recordId);
    
    if (!record || record.userId !== userId) {
      throw new Error('Record not found');
    }
    
    return record;
  }

  /**
   * Update record
   */
  async updateRecord(recordId, userId, updates) {
    const record = await RecordRepository.findById(recordId);
    
    if (!record || record.userId !== userId) {
      throw new Error('Record not found');
    }

    // If value is being updated, recalculate PR status
    if (updates.value !== undefined && updates.value !== record.value) {
      const bestRecord = await RecordRepository.findBestRecord(
        userId,
        record.exercise,
        record.type
      );

      // Check if new value would be a PR (comparing against other records)
      const tempRecord = new Record({ ...record, value: updates.value });
      
      // Get the best record excluding current
      const otherRecords = await RecordRepository.findExerciseHistory(userId, record.exercise, record.type);
      const otherBest = otherRecords
        .filter(r => r.id !== recordId)
        .reduce((best, curr) => {
          if (!best) return curr;
          return curr.isBetterThan(best) ? curr : best;
        }, null);

      updates.is_pr = tempRecord.isBetterThan(otherBest);
    }

    return RecordRepository.update(recordId, updates);
  }

  /**
   * Delete record
   */
  async deleteRecord(recordId, userId) {
    const record = await RecordRepository.findById(recordId);
    
    if (!record || record.userId !== userId) {
      throw new Error('Record not found');
    }

    return RecordRepository.delete(recordId);
  }

  /**
   * Get unique exercises
   */
  async getUniqueExercises(userId) {
    return RecordRepository.getUniqueExercises(userId);
  }

  /**
   * Get recent PRs
   */
  async getRecentPRs(userId, limit = 5) {
    return RecordRepository.getRecentPRs(userId, limit);
  }

  /**
   * Get PR statistics
   */
  async getPRStats(userId) {
    return RecordRepository.getPRStats(userId);
  }

  /**
   * Quick add record (simplified for fast entry)
   */
  async quickAdd(userId, exercise, type, value, notes = '') {
    return this.createRecord({
      userId,
      exercise,
      type,
      value,
      notes,
      date: new Date()
    });
  }
}

module.exports = new RecordService();

