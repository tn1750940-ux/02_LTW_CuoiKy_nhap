import { Router } from 'express';
import {
  getUsers,
  createUser,
  updateUser,
  toggleUserStatus,
  deleteUser,
} from '../controllers/userController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';
import {
  validateCreateUserInput,
  validateUpdateUserInput,
} from '../validators/userValidator.js';

const router = Router();

// Toàn bộ API quản lý tài khoản chỉ dành cho vai trò Admin
router.use(authenticate, authorizeRoles('admin'));

router.get('/', getUsers);
router.post('/', validateCreateUserInput, createUser);
router.put('/:id', validateUpdateUserInput, updateUser);
router.patch('/:id/status', toggleUserStatus);
router.delete('/:id', deleteUser);

export default router;
