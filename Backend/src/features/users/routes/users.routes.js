const express = require('express');
const router = express.Router();
const usersController = require('../controllers/users.controller');
const { authenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Protected for Admin only
router.get('/', authenticate, requireAdmin, usersController.getAllUsers);
router.post('/', authenticate, requireAdmin, usersController.createAdmin);
router.get('/roles', authenticate, requireAdmin, usersController.getRoles);
router.put('/:id/role', authenticate, requireAdmin, usersController.updateUserRole);
router.put('/:id/toggle-active', authenticate, requireAdmin, usersController.toggleUserActive);
router.delete('/:id', authenticate, requireAdmin, usersController.deleteUser);

module.exports = router;
