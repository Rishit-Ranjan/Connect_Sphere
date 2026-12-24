// routes/roomRoutes.js
import { Router } from 'express';
import roomController from '../controllers/roomController.js';
import { protect } from '../middlewares/authMiddleware.js';
import multer from 'multer';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { MESSAGE_MEDIA_DIR } from '../config/uploads.js';

const router = Router();
const roomMediaUpload = multer({
  storage: multer.diskStorage({
    destination: MESSAGE_MEDIA_DIR,
    filename: (req, file, callback) => callback(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`)
  }),
  limits: { fileSize: 20 * 1024 * 1024 }
});

router.post('/', protect, roomController.createRoom);
router.get('/', protect, roomController.getRooms);
router.post('/:roomId/verify-password', protect, roomController.verifyRoomPassword);
router.delete('/:roomId', protect, roomController.deleteRoom);
router.get('/:roomId/messages', protect, roomController.getRoomMessages);
router.get('/:roomId/messages/:messageId/media', protect, roomController.getRoomMessageMedia);
router.post('/:roomId/messages', protect, roomMediaUpload.single('attachment'), roomController.createRoomMessage);

export default router;
