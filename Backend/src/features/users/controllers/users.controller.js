const usersService = require('../services/users.service');

class UsersController {
  async getAllUsers(req, res, next) {
    try {
      const users = await usersService.getAllUsers();
      res.json({
        success: true,
        count: users.length,
        data: users
      });
    } catch (err) {
      next(err);
    }
  }

  async getRoles(req, res, next) {
    try {
      const roles = await usersService.getRoles();
      res.json({
        success: true,
        data: roles
      });
    } catch (err) {
      next(err);
    }
  }

  async updateUserRole(req, res, next) {
    try {
      const { roleId } = req.body;
      const user = await usersService.updateUserRole(
        req.params.id,
        roleId,
        req.user.id,
        req.ip
      );
      res.json({
        success: true,
        message: 'User role updated successfully',
        data: user
      });
    } catch (err) {
      next(err);
    }
  }

  async toggleUserActive(req, res, next) {
    try {
      const user = await usersService.toggleUserActive(
        req.params.id,
        req.user.id,
        req.ip
      );
      res.json({
        success: true,
        message: `User account ${user.is_active ? 'activated' : 'deactivated'}`,
        data: user
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new UsersController();
