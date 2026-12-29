import express, { json } from 'express';
import cors from 'cors';
import { config } from 'dotenv';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import postRoutes from './routes/postRoutes.js';
import noticeRoutes from './routes/noticeRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import resourceRoutes from './routes/resourceRoutes.js';
import roomRoutes from './routes/roomRoutes.js';
import errorMiddleware from './middlewares/errorMiddleware.js';
import directMessageRoutes from './routes/directMessageRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import { responseCache } from './middlewares/responseCache.js';
import { AVATARS_DIR } from './config/uploads.js';

config();

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
  exposedHeaders: ['X-Download-Count']
}));
app.use(json());
app.use(cookieParser());
app.use(morgan('dev'));
app.use(responseCache);
app.use('/api/users/avatars', express.static(AVATARS_DIR, { immutable: true, maxAge: '1y' }));

app.get('/', (req, res) => {
  res.json({ message: 'ConnectSphere API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/notices', noticeRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/direct-messages', directMessageRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chat', chatRoutes);

app.use(errorMiddleware);

export const listen = (port, callback) => {
  return app.listen(port, callback);
};

export default app;
