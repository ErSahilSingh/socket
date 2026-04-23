import type { Request, Response } from 'express';
import {
  getSession,
  createSession,
} from '../services/sessionService.js';
import { hydrateSessionMessages } from '../services/messageHistoryService.js';

export async function createSessionHandler(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const name = req.body?.name as string | undefined;
    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'need a name' });
      return;
    }
    const session = await createSession(name.trim());
    res.status(201).json({
      sessionId: session.id,
      name: session.name,
      createdAt: session.createdAt,
    });
  } catch {
    res.status(500).json({ error: 'Failed to create session' });
  }
}

export async function joinSessionHandler(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const sessionId = req.body?.sessionId as string | undefined;
    if (!sessionId || typeof sessionId !== 'string' || !sessionId.trim()) {
      res.status(400).json({ error: 'sessionId is required' });
      return;
    }
    const sid = sessionId.trim();
    const hydrated = await hydrateSessionMessages(sid);
    if (!hydrated) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    const session = getSession(sid);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    res.json({
      sessionId: session.id,
      name: session.name,
    });
  } catch {
    res.status(500).json({ error: 'Failed to join session' });
  }
}

export async function getSessionByIdHandler(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const rawId = req.params.id;
    const id = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!id || typeof id !== 'string') {
      res.status(400).json({ error: 'id is required' });
      return;
    }
    const hydrated = await hydrateSessionMessages(id);
    if (!hydrated) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    const session = getSession(id);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    res.json(session);
  } catch {
    res.status(500).json({ error: 'Failed to get session' });
  }
}
