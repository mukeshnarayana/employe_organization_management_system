const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Authenticates incoming requests using a Bearer JWT token.
 * Attaches the authenticated user (without password) to req.user.
 */
async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Access denied. Authorization token is missing or malformed.',
      });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        message: 'Access denied. Authorization token is missing.',
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: 'Server configuration error: JWT secret is missing.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id || decoded.userId || decoded._id || decoded.sub;

    if (!userId) {
      return res.status(401).json({
        message: 'Invalid token payload.',
      });
    }

    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(401).json({
        message: 'Invalid token. User not found.',
      });
    }

    if ((user.role === 'manager' || user.role === 'employee') && !user.employee) {
      return res.status(403).json({
        message: 'Manager and employee accounts must be linked to an employee record.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Token has expired. Please log in again.',
      });
    }

    if (error.name === 'JsonWebTokenError' || error.name === 'NotBeforeError') {
      return res.status(401).json({
        message: 'Invalid authentication token.',
      });
    }

    return res.status(500).json({
      message: 'Authentication failed due to a server error.',
    });
  }
}

module.exports = authMiddleware;
