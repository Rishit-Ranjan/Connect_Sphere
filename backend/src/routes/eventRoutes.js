import { Router } from 'express';
import eventController from '../controllers/eventController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = Router();
router.use(protect);
router.get('/', eventController.getEvents);
router.post('/', eventController.createEvent);
router.patch('/:eventId', eventController.updateEvent);
router.delete('/:eventId', eventController.deleteEvent);
export default router;
