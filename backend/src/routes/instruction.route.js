import { Router } from 'express';
import { deleteAllInstructions } from '../controllers/instruction.controller.js';
import requireAuth from '../middleware/auth.middleware.js';
import requireRecentAuth from '../middleware/recent-auth.middleware.js';

const router = Router();

router.delete('/', requireAuth, requireRecentAuth, deleteAllInstructions);

export default router;
