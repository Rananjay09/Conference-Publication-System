const mongoose = require('mongoose');
const User = require('../models/User');

const VALID_ROLES = ['author', 'reviewer', 'chair', 'organizer', 'admin'];

/**
 * Resolves the active demo profile from X-Demo-User-Id or X-Demo-Role headers.
 * Clearly isolated prototype middleware — replaces JWT session lookup for viva demo switching.
 */
const attachDemoUser = async (req, res, next) => {
  try {
    const headerUserId = req.header('x-demo-user-id');
    const headerRole = (req.header('x-demo-role') || 'author').toLowerCase();

    let user = null;

    if (headerUserId && mongoose.Types.ObjectId.isValid(headerUserId)) {
      user = await User.findById(headerUserId).lean();
    }

    if (!user && VALID_ROLES.includes(headerRole)) {
      user = await User.findOne({ role: headerRole, isDemoProfile: true, isActive: true }).lean();
      if (!user) {
        user = await User.findOne({ role: headerRole, isActive: true }).lean();
      }
    }

    if (!user) {
      user = await User.findOne({ isActive: true }).lean();
    }

    req.currentUser = user || null;
    req.currentRole = VALID_ROLES.includes(headerRole)
      ? headerRole
      : user?.role || 'author';

    return next();
  } catch (err) {
    return next(err);
  }
};

/**
 * Enforces role-based authorization aligned with FR-01.6 and DFD actors.
 */
const requireRoles = (...allowedRoles) => (req, res, next) => {
  const activeRole = req.currentRole || req.currentUser?.role;
  if (!activeRole || !allowedRoles.includes(activeRole)) {
    return res.status(403).json({
      success: false,
      message: `Access restricted. This operation requires one of the following roles: ${allowedRoles.join(', ')}.`,
    });
  }
  return next();
};

module.exports = {
  attachDemoUser,
  requireRoles,
  VALID_ROLES,
};
