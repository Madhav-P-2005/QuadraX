// Firebase Admin SDK Configuration
const admin = require('firebase-admin');
require('dotenv').config();

let firebaseInitialized = false;

class FirebaseService {
  constructor() {
    if (!firebaseInitialized) {
      this.initializeFirebase();
    }
  }

  /**
   * Initialize Firebase Admin SDK
   */
  initializeFirebase() {
    try {
      // Check if Firebase credentials are provided and not null
      if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY && process.env.FIREBASE_SERVICE_ACCOUNT_KEY !== 'null') {
        // Initialize with service account key (recommended for server)
        const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);

        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
          projectId: serviceAccount.project_id
        });

        console.log('✅ Firebase Admin SDK initialized with service account');
      } else {
        console.log('⚠️ Firebase service account key not configured - using mock authentication');
        // Don't initialize Firebase - use mock responses
        return;
      }

      firebaseInitialized = true;
    } catch (error) {
      console.error('❌ Failed to initialize Firebase:', error.message);
      // Continue without Firebase for demo purposes
    }
  }

  /**
   * Verify Firebase ID token
   * @param {string} idToken - Firebase ID token from client
   * @returns {Object} Decoded token data
   */
  async verifyIdToken(idToken) {
    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      return {
        success: true,
        data: {
          uid: decodedToken.uid,
          email: decodedToken.email,
          emailVerified: decodedToken.email_verified,
          name: decodedToken.name,
          picture: decodedToken.picture,
          iss: decodedToken.iss,
          aud: decodedToken.aud,
          auth_time: decodedToken.auth_time,
          user_id: decodedToken.user_id,
          sub: decodedToken.sub,
          iat: decodedToken.iat,
          exp: decodedToken.exp,
          firebase: decodedToken.firebase
        },
        message: 'Token verified successfully'
      };
    } catch (error) {
      console.error('Error verifying Firebase token:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to verify token'
      };
    }
  }

  /**
   * Create custom token for user
   * @param {string} uid - User ID
   * @param {Object} additionalClaims - Additional claims
   * @returns {Object} Custom token
   */
  async createCustomToken(uid, additionalClaims = {}) {
    try {
      const customToken = await admin.auth().createCustomToken(uid, additionalClaims);
      return {
        success: true,
        data: {
          customToken,
          uid
        },
        message: 'Custom token created successfully'
      };
    } catch (error) {
      console.error('Error creating custom token:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to create custom token'
      };
    }
  }

  /**
   * Get user by UID
   * @param {string} uid - User ID
   * @returns {Object} User data
   */
  async getUser(uid) {
    try {
      const userRecord = await admin.auth().getUser(uid);
      return {
        success: true,
        data: {
          uid: userRecord.uid,
          email: userRecord.email,
          emailVerified: userRecord.emailVerified,
          displayName: userRecord.displayName,
          photoURL: userRecord.photoURL,
          phoneNumber: userRecord.phoneNumber,
          disabled: userRecord.disabled,
          metadata: userRecord.metadata,
          providerData: userRecord.providerData
        },
        message: 'User retrieved successfully'
      };
    } catch (error) {
      console.error('Error getting user:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to get user'
      };
    }
  }

  /**
   * Update user profile
   * @param {string} uid - User ID
   * @param {Object} updates - User updates
   * @returns {Object} Update result
   */
  async updateUser(uid, updates) {
    try {
      const userRecord = await admin.auth().updateUser(uid, updates);
      return {
        success: true,
        data: {
          uid: userRecord.uid,
          email: userRecord.email,
          displayName: userRecord.displayName,
          photoURL: userRecord.photoURL
        },
        message: 'User updated successfully'
      };
    } catch (error) {
      console.error('Error updating user:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to update user'
      };
    }
  }

  /**
   * Delete user
   * @param {string} uid - User ID
   * @returns {Object} Delete result
   */
  async deleteUser(uid) {
    try {
      await admin.auth().deleteUser(uid);
      return {
        success: true,
        message: 'User deleted successfully'
      };
    } catch (error) {
      console.error('Error deleting user:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to delete user'
      };
    }
  }

  /**
   * Send password reset email
   * @param {string} email - User email
   * @returns {Object} Reset result
   */
  async sendPasswordResetEmail(email) {
    try {
      await admin.auth().generatePasswordResetLink(email);
      return {
        success: true,
        message: 'Password reset email sent successfully'
      };
    } catch (error) {
      console.error('Error sending password reset email:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to send password reset email'
      };
    }
  }
}

const firebaseService = new FirebaseService();

module.exports = {
  FirebaseService,
  firebaseService,
  admin
};
