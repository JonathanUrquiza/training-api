/**
 * DataBridgeFactory
 * Factory Pattern - Creates appropriate data bridge based on configuration
 * 
 * This allows easy switching between different database implementations.
 */
const PostgresBridge = require('./PostgresBridge');

class DataBridgeFactory {
  constructor() {
    this.bridges = {
      postgres: PostgresBridge,
      postgresql: PostgresBridge,
      // Future implementations can be added here:
      // mongodb: MongoDBBridge,
      // mysql: MySQLBridge,
    };
    
    this.currentBridge = null;
  }

  /**
   * Get the data bridge based on configuration
   */
  getBridge(type = 'postgres') {
    if (this.currentBridge) {
      return this.currentBridge;
    }
    
    const bridge = this.bridges[type.toLowerCase()];
    
    if (!bridge) {
      throw new Error(`Unknown bridge type: ${type}. Available types: ${Object.keys(this.bridges).join(', ')}`);
    }
    
    this.currentBridge = bridge;
    return bridge;
  }

  /**
   * Register a new bridge type
   */
  registerBridge(type, bridge) {
    this.bridges[type.toLowerCase()] = bridge;
  }

  /**
   * Get available bridge types
   */
  getAvailableTypes() {
    return Object.keys(this.bridges);
  }

  /**
   * Reset current bridge (useful for testing)
   */
  reset() {
    this.currentBridge = null;
  }
}

module.exports = new DataBridgeFactory();

