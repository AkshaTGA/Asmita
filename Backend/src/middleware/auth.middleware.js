const jwt = require('jsonwebtoken');
const authRepository = require('../features/auth/repositories/auth.repository');
const { getMasterAdmin, buildMasterUser } = require('../config/masterAdmin');

const { getJwtSecret } = require('../config/security');
const JWT_SECRET = getJwtSecret();

// Authenticate via HTTP-only Cookie or Authorization Bearer header
async function authenticate(req, res, next) {
  try {
    let token = null;

    if (req.cookies && (req.cookies.asmita_token || req.cookies.pancha_token)) {
      token = req.cookies.asmita_token || req.cookies.pancha_token;
    } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.'
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    if (decoded.isMaster) {
      const envMaster = getMasterAdmin();
      if (!envMaster || decoded.email !== envMaster.email || decoded.fp !== envMaster.fingerprint) {
        return res.status(401).json({
          success: false,
          message: 'Session expired or master admin credentials changed. Please log in again.'
        });
      }
      req.user = buildMasterUser(envMaster);
      return next();
    }

    // Fetch user details and role from repository (handles PostgreSQL and Memory)
    const user = await authRepository.findById(decoded.id);
    if (!user || !user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Invalid session or account deactivated.'
      });
    }

    const normalizedRole = (user.role_name === 'super_admin' || user.role_name === 'admin') ? 'admin' : (user.role_name || 'admin');

    req.user = {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      roleId: user.role_id,
      role: normalizedRole,
      isMaster: false
    };

    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Session expired or invalid token. Please log in again.'
    });
  }
}

// Like authenticate, but never rejects: req.user is set when a valid session is present
// and left undefined otherwise. Used on public routes that expose extra data to admins.
function optionalAuthenticate(req, res, next) {
  authenticate(req, { status: () => ({ json: () => next() }) }, next);
}

// Authorize exclusively for ADMIN role
function isAdminUser(user) {
  return Boolean(user) && (user.role === 'admin' || user.role === 'super_admin');
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Administrator privileges required.'
    });
  }

  next();
}

// Backward-compatible role check (maps all staff roles to admin requirement)
function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    // As per specification: Only one role: ADMIN
    if (req.user.role === 'admin' || req.user.role === 'super_admin' || allowedRoles.includes(req.user.role)) {
      return next();
    }
    return res.status(403).json({
      success: false,
      message: 'Access denied. Administrator privileges required.'
    });
  };
}

module.exports = {
  authenticate,
  optionalAuthenticate,
  isAdminUser,
  requireAdmin,
  requireRoles
};
