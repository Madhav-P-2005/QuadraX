// Firebase Authentication Middleware
const { firebaseService } = require('../services/firebaseService');

/**
 * Add CORS headers to response
 * @param {Object} res - Express response object
 */
const addCorsHeaders = (res) => {
  const origin = process.env.NODE_ENV === 'production'
    ? ['https://your-frontend-domain.com']
    : ['http://localhost:3000', 'http://localhost:3001'];

  res.header('Access-Control-Allow-Origin', origin[0]); // Use first origin for now
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  return res;
};

/**
 * Middleware to verify Firebase ID token
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const verifyFirebaseToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      addCorsHeaders(res).status(401).json({
        success: false,
        error: 'No authorization token provided',
        message: 'Please provide a valid Bearer token in the Authorization header'
      });
      return;
    }

    const idToken = authHeader.split('Bearer ')[1];

    if (!idToken) {
      addCorsHeaders(res).status(401).json({
        success: false,
        error: 'Invalid authorization token',
        message: 'Token format is invalid'
      });
      return;
    }

    // Verify the Firebase ID token
    const verificationResult = await firebaseService.verifyIdToken(idToken);

    if (!verificationResult.success) {
      addCorsHeaders(res).status(401).json({
        success: false,
        error: 'Invalid or expired token',
        message: verificationResult.message
      });
      return;
    }

    // Attach user information to request object
    req.user = verificationResult.data;
    next();

  } catch (error) {
    console.error('Auth middleware error:', error);
    addCorsHeaders(res).status(500).json({
      success: false,
      error: 'Authentication error',
      message: 'Failed to authenticate request'
    });
  }
};

/**
 * Optional authentication middleware (doesn't fail if no token)
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const idToken = authHeader.split('Bearer ')[1];

      if (idToken) {
        const verificationResult = await firebaseService.verifyIdToken(idToken);

        if (verificationResult.success) {
          req.user = verificationResult.data;
        }
      }
    }

    next();
  } catch (error) {
    // Don't fail for optional auth, just continue without user
    console.warn('Optional auth failed:', error.message);
    next();
  }
};

/**
 * Admin role verification middleware
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const requireAdmin = async (req, res, next) => {
  try {
    // First verify the token
    await verifyFirebaseToken(req, res, () => {});

    // Check if user has admin claims
    if (!req.user || !req.user.admin) {
      addCorsHeaders(res).status(403).json({
        success: false,
        error: 'Insufficient permissions',
        message: 'Admin access required'
      });
      return;
    }

    next();
  } catch (error) {
    console.error('Admin middleware error:', error);
    addCorsHeaders(res).status(500).json({
      success: false,
      error: 'Authorization error',
      message: 'Failed to verify admin permissions'
    });
  }
};

/**
 * User ownership verification middleware
 * @param {string} userIdParam - Parameter name containing user ID
 * @returns {Function} Middleware function
 */
const requireOwnership = (userIdParam = 'userId') => {
  return async (req, res, next) => {
    try {
      // First verify the token
      await verifyFirebaseToken(req, res, () => {});

      const requestedUserId = req.params[userIdParam] || req.body.userId;

      // Check if user owns the resource
      if (!req.user || req.user.uid !== requestedUserId) {
        addCorsHeaders(res).status(403).json({
          success: false,
          error: 'Access denied',
          message: 'You can only access your own resources'
        });
        return;
      }

      next();
    } catch (error) {
      console.error('Ownership middleware error:', error);
      addCorsHeaders(res).status(500).json({
        success: false,
        error: 'Authorization error',
        message: 'Failed to verify resource ownership'
      });
    }
  };
};

module.exports = {
  verifyFirebaseToken,
  optionalAuth,
  requireAdmin,
  requireOwnership
};
