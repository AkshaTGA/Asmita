const authService = require('../services/auth.service');

const isProd = process.env.NODE_ENV === 'production';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProd,
  // Cross-site cookie (Vercel frontend -> Render backend) requires SameSite=None and Secure=true in production
  sameSite: isProd ? 'none' : 'lax',
  maxAge: 24 * 60 * 60 * 1000, // 1 day
  path: '/'
};

class AuthController {
  // Public registration is disabled
  async register(req, res) {
    return res.status(404).json({
      success: false,
      message: 'Public registration is disabled. Administrator login only.'
    });
  }

  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress;

      const result = await authService.login({ email, password }, ipAddress);

      // Set HTTP-Only Cookie with JWT token
      res.cookie('asmita_token', result.token, COOKIE_OPTIONS);
      res.cookie('pancha_token', result.token, COOKIE_OPTIONS);

      res.json({
        success: true,
        message: 'Logged in successfully',
        data: {
          user: result.user,
          token: result.token
        }
      });
    } catch (err) {
      next(err);
    }
  }

  async logout(req, res) {
    const clearOpts = {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      path: '/'
    };
    res.clearCookie('asmita_token', clearOpts);
    res.clearCookie('pancha_token', clearOpts);

    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  }

  async getCurrentUser(req, res, next) {
    try {
      if (req.user.isMaster) {
        return res.json({
          success: true,
          data: {
            id: null,
            email: req.user.email,
            fullName: req.user.fullName,
            phone: null,
            roleId: 1,
            role: 'admin',
            role_name: 'admin',
            isMaster: true
          }
        });
      }

      const user = await authService.getCurrentUser(req.user.id);
      res.json({
        success: true,
        data: {
          id: user.id,
          email: user.email,
          fullName: user.full_name,
          phone: user.phone,
          roleId: user.role_id,
          role: 'admin',
          role_name: 'admin',
          isMaster: false
        }
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AuthController();
