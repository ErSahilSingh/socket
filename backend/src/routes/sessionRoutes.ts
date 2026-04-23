import { Router } from 'express';
import {
  createSessionHandler,
  joinSessionHandler,
  getSessionByIdHandler,
} from '../controllers/sessionController.js';

export const sessionRoutes = Router();

sessionRoutes.post('/create', createSessionHandler);
sessionRoutes.post('/join', joinSessionHandler);
sessionRoutes.get('/:id', getSessionByIdHandler);
