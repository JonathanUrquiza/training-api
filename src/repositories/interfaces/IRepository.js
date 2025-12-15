/**
 * IRepository Interface
 * Repository Pattern - Base interface for all repositories
 * 
 * This defines the contract that all repositories must implement,
 * providing a consistent API for data access operations.
 */
class IRepository {
  /**
   * Find entity by ID
   * @param {string|number} id - Entity ID
   * @returns {Promise<Object|null>} - Entity or null
   */
  async findById(id) {
    throw new Error('Method findById() must be implemented');
  }

  /**
   * Find all entities
   * @param {Object} options - Query options (filters, pagination, etc.)
   * @returns {Promise<Array>} - Array of entities
   */
  async findAll(options = {}) {
    throw new Error('Method findAll() must be implemented');
  }

  /**
   * Create new entity
   * @param {Object} entity - Entity data
   * @returns {Promise<Object>} - Created entity
   */
  async create(entity) {
    throw new Error('Method create() must be implemented');
  }

  /**
   * Update existing entity
   * @param {string|number} id - Entity ID
   * @param {Object} data - Updated data
   * @returns {Promise<Object>} - Updated entity
   */
  async update(id, data) {
    throw new Error('Method update() must be implemented');
  }

  /**
   * Delete entity
   * @param {string|number} id - Entity ID
   * @returns {Promise<boolean>} - Success status
   */
  async delete(id) {
    throw new Error('Method delete() must be implemented');
  }

  /**
   * Count entities
   * @param {Object} filters - Optional filters
   * @returns {Promise<number>} - Count
   */
  async count(filters = {}) {
    throw new Error('Method count() must be implemented');
  }
}

module.exports = IRepository;

