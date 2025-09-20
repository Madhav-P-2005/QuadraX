// Authentication Routes
const express = require('express');
const router = express.Router();
const { firebaseService } = require('../services/firebaseService');
const { verifyFirebaseToken, optionalAuth } = require('../middleware/authMiddleware');

// Import existing services
const WalletService = require('../services/walletService');
const { db } = require('../config/database');

const walletService = new WalletService();

/**
 * @route POST /auth/verify
 * @desc Verify Firebase ID token and return user info
 */
router.post('/verify', async (req, res) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({
        success: false,
        error: 'ID token is required',
        message: 'Please provide a Firebase ID token'
      });
    }

    const verificationResult = await firebaseService.verifyIdToken(idToken);

    if (!verificationResult.success) {
      return res.status(401).json({
        success: false,
        error: 'Invalid token',
        message: verificationResult.message
      });
    }

    res.json(verificationResult);

  } catch (error) {
    console.error('Error verifying token:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to verify token'
    });
  }
});

/**
 * @route GET /auth/me
 * @desc Get current user information (requires authentication)
 */
router.get('/me', verifyFirebaseToken, async (req, res) => {
  try {
    const userResult = await firebaseService.getUser(req.user.uid);

    if (!userResult.success) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
        message: userResult.message
      });
    }

    res.json(userResult);

  } catch (error) {
    console.error('Error getting user:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to get user information'
    });
  }
});

/**
 * @route PUT /auth/profile
 * @desc Update user profile (requires authentication)
 */
router.put('/profile', verifyFirebaseToken, async (req, res) => {
  try {
    const { displayName, photoURL } = req.body;

    const updateData = {};
    if (displayName) updateData.displayName = displayName;
    if (photoURL) updateData.photoURL = photoURL;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No update data provided',
        message: 'Please provide displayName or photoURL to update'
      });
    }

    const updateResult = await firebaseService.updateUser(req.user.uid, updateData);

    if (!updateResult.success) {
      return res.status(400).json({
        success: false,
        error: 'Update failed',
        message: updateResult.message
      });
    }

    res.json(updateResult);

  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to update profile'
    });
  }
});

/**
 * @route POST /auth/wallet/link
 * @desc Link a wallet to authenticated user
 */
router.post('/wallet/link', verifyFirebaseToken, async (req, res) => {
  try {
    const { walletAddress } = req.body;

    if (!walletAddress) {
      return res.status(400).json({
        success: false,
        error: 'Wallet address is required',
        message: 'Please provide a wallet address to link'
      });
    }

    // Validate wallet address
    const validation = walletService.validateAddress(walletAddress);
    if (!validation.success || !validation.data.isValid) {
      return res.status(400).json({
        success: false,
        error: 'Invalid wallet address',
        message: 'Please provide a valid Ethereum address'
      });
    }

    // Store user-wallet relationship in database
    const linkData = {
      userId: req.user.uid,
      walletAddress: validation.data.checksumAddress,
      linkedAt: new Date().toISOString(),
      isPrimary: true // For now, each user can have one primary wallet
    };

    const linkResult = await db.createUserWalletLink(linkData);

    if (!linkResult.success) {
      return res.status(500).json({
        success: false,
        error: 'Failed to link wallet',
        message: linkResult.message
      });
    }

    res.json({
      success: true,
      data: {
        userId: req.user.uid,
        walletAddress: validation.data.checksumAddress,
        linkedAt: linkData.linkedAt
      },
      message: 'Wallet linked successfully'
    });

  } catch (error) {
    console.error('Error linking wallet:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to link wallet'
    });
  }
});

/**
 * @route GET /auth/wallet
 * @desc Get user's linked wallets
 */
router.get('/wallet', verifyFirebaseToken, async (req, res) => {
  try {
    const walletsResult = await db.getUserWallets(req.user.uid);

    if (!walletsResult.success) {
      return res.status(500).json({
        success: false,
        error: 'Failed to get wallets',
        message: walletsResult.message
      });
    }

    res.json(walletsResult);

  } catch (error) {
    console.error('Error getting user wallets:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to get user wallets'
    });
  }
});

/**
 * @route POST /auth/logout
 * @desc Logout (mainly for logging purposes)
 */
router.post('/logout', optionalAuth, async (req, res) => {
  try {
    // Firebase tokens are stateless, so logout is mainly for client-side cleanup
    // We can log the logout event for analytics

    const userId = req.user ? req.user.uid : 'anonymous';

    console.log(`User logout: ${userId}`);

    res.json({
      success: true,
      message: 'Logged out successfully'
    });

  } catch (error) {
    console.error('Error during logout:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Logout error'
    });
  }
});

/**
 * @route POST /auth/custom-token
 * @desc Create custom Firebase token (for advanced use cases)
 */
router.post('/custom-token', verifyFirebaseToken, async (req, res) => {
  try {
    const customTokenResult = await firebaseService.createCustomToken(req.user.uid);

    if (!customTokenResult.success) {
      return res.status(500).json({
        success: false,
        error: 'Failed to create custom token',
        message: customTokenResult.message
      });
    }

    res.json(customTokenResult);

  } catch (error) {
    console.error('Error creating custom token:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to create custom token'
    });
  }
});

module.exports = router;
