const { ethers } = require('ethers');

class ErrorHandler {
  /**
   * Standard error response format
   */
  static createErrorResponse(error, message = 'An error occurred', statusCode = 500) {
    return {
      success: false,
      error: error.message || error,
      message,
      statusCode,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Handle blockchain-specific errors
   */
  static handleBlockchainError(error) {
    // Common ethers.js error patterns
    if (error.code === 'NETWORK_ERROR') {
      return this.createErrorResponse(error, 'Network connection failed. Please check your internet connection.', 503);
    }
    
    if (error.code === 'INSUFFICIENT_FUNDS') {
      return this.createErrorResponse(error, 'Insufficient funds for transaction.', 400);
    }
    
    if (error.code === 'UNPREDICTABLE_GAS_LIMIT') {
      return this.createErrorResponse(error, 'Transaction may fail. Please check recipient address and amount.', 400);
    }
    
    if (error.code === 'REPLACEMENT_UNDERPRICED') {
      return this.createErrorResponse(error, 'Gas price too low to replace existing transaction.', 400);
    }
    
    if (error.code === 'NONCE_EXPIRED') {
      return this.createErrorResponse(error, 'Transaction nonce expired. Please try again.', 400);
    }
    
    if (error.message && error.message.includes('invalid address')) {
      return this.createErrorResponse(error, 'Invalid Ethereum address format.', 400);
    }
    
    if (error.message && error.message.includes('invalid mnemonic')) {
      return this.createErrorResponse(error, 'Invalid mnemonic phrase. Please check and try again.', 400);
    }
    
    return this.createErrorResponse(error, 'Blockchain operation failed.', 500);
  }

  /**
   * Handle API validation errors
   */
  static handleValidationError(field, value, rules) {
    const errors = [];
    
    if (rules.required && (!value || value.toString().trim() === '')) {
      errors.push(`${field} is required`);
    }
    
    if (rules.isAddress && value) {
      if (!ethers.isAddress(value)) {
        errors.push(`${field} must be a valid Ethereum address`);
      }
    }
    
    if (rules.isPositiveNumber && value) {
      const num = parseFloat(value);
      if (isNaN(num) || num <= 0) {
        errors.push(`${field} must be a positive number`);
      }
    }
    
    if (rules.minLength && value && value.length < rules.minLength) {
      errors.push(`${field} must be at least ${rules.minLength} characters long`);
    }
    
    if (rules.maxLength && value && value.length > rules.maxLength) {
      errors.push(`${field} must be no more than ${rules.maxLength} characters long`);
    }
    
    if (rules.isHex && value) {
      if (!/^0x[0-9a-fA-F]*$/.test(value)) {
        errors.push(`${field} must be a valid hexadecimal string`);
      }
    }
    
    return errors;
  }

  /**
   * Validate wallet creation parameters
   */
  static validateWalletCreation(data) {
    const errors = [];
    
    // No specific validation needed for wallet creation
    // But we can add future validations here
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate wallet import parameters
   */
  static validateWalletImport(data) {
    const errors = [];
    
    const mnemonicErrors = this.handleValidationError('mnemonic', data.mnemonic, {
      required: true,
      minLength: 10
    });
    errors.push(...mnemonicErrors);
    
    // Additional mnemonic validation
    if (data.mnemonic && !ethers.Mnemonic.isValidMnemonic(data.mnemonic)) {
      errors.push('Invalid mnemonic phrase format');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate transaction parameters
   */
  static validateTransaction(data) {
    const errors = [];
    
    const privateKeyErrors = this.handleValidationError('privateKey', data.privateKey, {
      required: true,
      isHex: true,
      minLength: 66
    });
    errors.push(...privateKeyErrors);
    
    const toErrors = this.handleValidationError('to', data.to, {
      required: true,
      isAddress: true
    });
    errors.push(...toErrors);
    
    const amountErrors = this.handleValidationError('amount', data.amount, {
      required: true,
      isPositiveNumber: true
    });
    errors.push(...amountErrors);
    
    // Additional validations
    if (data.amount && parseFloat(data.amount) > 1000) {
      errors.push('Amount too large for testnet. Maximum 1000 ETH per transaction.');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate gas estimation parameters
   */
  static validateGasEstimation(data) {
    const errors = [];
    
    const fromErrors = this.handleValidationError('from', data.from, {
      required: true,
      isAddress: true
    });
    errors.push(...fromErrors);
    
    const toErrors = this.handleValidationError('to', data.to, {
      required: true,
      isAddress: true
    });
    errors.push(...toErrors);
    
    if (data.value) {
      const valueErrors = this.handleValidationError('value', data.value, {
        isPositiveNumber: true
      });
      errors.push(...valueErrors);
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Sanitize input data
   */
  static sanitizeInput(data) {
    const sanitized = {};
    
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === 'string') {
        // Trim whitespace
        sanitized[key] = value.trim();
        
        // Convert addresses to checksum format
        if (key.toLowerCase().includes('address') || key === 'to' || key === 'from') {
          try {
            if (ethers.isAddress(sanitized[key])) {
              sanitized[key] = ethers.getAddress(sanitized[key]);
            }
          } catch (error) {
            // Keep original value if checksum conversion fails
          }
        }
      } else {
        sanitized[key] = value;
      }
    }
    
    return sanitized;
  }

  /**
   * Rate limiting helper
   */
  static createRateLimitError(resetTime) {
    return {
      success: false,
      error: 'Rate limit exceeded',
      message: 'Too many requests. Please try again later.',
      statusCode: 429,
      retryAfter: resetTime,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Database error handler
   */
  static handleDatabaseError(error) {
    if (error.code === 'permission-denied') {
      return this.createErrorResponse(error, 'Database access denied.', 403);
    }
    
    if (error.code === 'not-found') {
      return this.createErrorResponse(error, 'Requested data not found.', 404);
    }
    
    if (error.code === 'already-exists') {
      return this.createErrorResponse(error, 'Data already exists.', 409);
    }
    
    if (error.code === 'deadline-exceeded') {
      return this.createErrorResponse(error, 'Database operation timeout.', 504);
    }
    
    return this.createErrorResponse(error, 'Database operation failed.', 500);
  }

  /**
   * Express middleware for error handling
   */
  static expressErrorHandler(error, req, res, next) {
    console.error('Express Error Handler:', error);
    
    // Handle different types of errors
    let errorResponse;
    
    if (error.code && error.code.startsWith('FIRESTORE_')) {
      errorResponse = this.handleDatabaseError(error);
    } else if (error.code && (error.code.startsWith('NETWORK_') || error.code.startsWith('CALL_'))) {
      errorResponse = this.handleBlockchainError(error);
    } else if (error.name === 'ValidationError') {
      errorResponse = this.createErrorResponse(error, 'Invalid input data.', 400);
    } else {
      errorResponse = this.createErrorResponse(error, 'Internal server error.', 500);
    }
    
    res.status(errorResponse.statusCode).json(errorResponse);
  }

  /**
   * Async wrapper for route handlers
   */
  static asyncHandler(fn) {
    return (req, res, next) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  }

  /**
   * Security validations
   */
  static validateSecurityConstraints(data) {
    const warnings = [];
    
    // Check for common security issues
    if (data.privateKey && data.privateKey.length < 64) {
      warnings.push('Private key appears to be too short');
    }
    
    if (data.mnemonic && data.mnemonic.split(' ').length < 12) {
      warnings.push('Mnemonic phrase appears to be too short');
    }
    
    // Check for obviously invalid values
    if (data.amount && parseFloat(data.amount) > 10000) {
      warnings.push('Transaction amount is unusually large for testnet');
    }
    
    return warnings;
  }

  /**
   * Log error for monitoring
   */
  static logError(error, context = {}) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      error: {
        message: error.message,
        stack: error.stack,
        code: error.code
      },
      context
    };
    
    console.error('ERROR LOG:', JSON.stringify(logEntry, null, 2));
    
    // In production, send to monitoring service
    // await sendToMonitoringService(logEntry);
  }
}

// Middleware factory for request validation
function createValidationMiddleware(validationFunction) {
  return (req, res, next) => {
    try {
      const sanitizedData = ErrorHandler.sanitizeInput(req.body);
      const validation = validationFunction(sanitizedData);
      
      if (!validation.isValid) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: validation.errors,
          message: 'Please check your input and try again.'
        });
      }
      
      // Check security constraints
      const securityWarnings = ErrorHandler.validateSecurityConstraints(sanitizedData);
      if (securityWarnings.length > 0) {
        console.warn('Security warnings:', securityWarnings);
      }
      
      // Replace req.body with sanitized data
      req.body = sanitizedData;
      next();
    } catch (error) {
      ErrorHandler.logError(error, { route: req.path, method: req.method });
      res.status(500).json(ErrorHandler.createErrorResponse(error));
    }
  };
}

module.exports = {
  ErrorHandler,
  createValidationMiddleware,
  
  // Validation middleware exports
  validateWalletCreation: createValidationMiddleware(ErrorHandler.validateWalletCreation),
  validateWalletImport: createValidationMiddleware(ErrorHandler.validateWalletImport),
  validateTransaction: createValidationMiddleware(ErrorHandler.validateTransaction),
  validateGasEstimation: createValidationMiddleware(ErrorHandler.validateGasEstimation)
};