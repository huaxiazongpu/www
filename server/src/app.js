import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './config/index.js';
import healthRoutes from './routes/health.js';
import authRoutes from './routes/auth.js';
import genealogyRoutes from './routes/genealogies.js';
import personRoutes from './routes/persons.js';
import userRoutes from './routes/users.js';
import claimRoutes from './routes/claims.js';
import publicRoutes from './routes/public.js';
import hallRoutes from './routes/halls.js';
import uploadRoutes, { uploadsDir } from './routes/uploads.js';
import messageRoutes from './routes/messages.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();

app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
if (config.nodeEnv === 'development') app.use(morgan('dev'));

app.use('/uploads', express.static(uploadsDir));
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/genealogies', genealogyRoutes);
app.use('/api/persons', personRoutes);
app.use('/api/users', userRoutes);
app.use('/api/claims', claimRoutes);
app.use('/api/halls', hallRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/public', publicRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
