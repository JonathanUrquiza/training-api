/**
 * IDataBridge Interface
 * Bridge Pattern - Abstraction interface for data operations
 * 
 * This separates the abstraction (what operations are available)
 * from the implementation (how they are performed - PostgreSQL, MongoDB, etc.)
 */
class IDataBridge {
  /**
   * Get data source name
   */
  getSourceName() {
    throw new Error('Method getSourceName() must be implemented');
  }

  /**
   * Execute a read operation
   * @param {string} operation - Operation name
   * @param {Object} params - Operation parameters
   */
  async read(operation, params) {
    throw new Error('Method read() must be implemented');
  }

  /**
   * Execute a write operation
   * @param {string} operation - Operation name
   * @param {Object} data - Data to write
   */
  async write(operation, data) {
    throw new Error('Method write() must be implemented');
  }

  /**
   * Execute a delete operation
   * @param {string} operation - Operation name
   * @param {Object} params - Operation parameters
   */
  async remove(operation, params) {
    throw new Error('Method remove() must be implemented');
  }

  /**
   * Execute a batch operation
   * @param {Array} operations - Array of operations
   */
  async batch(operations) {
    throw new Error('Method batch() must be implemented');
  }
}

module.exports = IDataBridge;

