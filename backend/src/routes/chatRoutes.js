import { Router } from 'express';
import chatController from '../controllers/chatController.js';

const router = Router();

router.post('/', chatController.handleChat);
router.post('/support', chatController.createSupportTicket);

export default router;
