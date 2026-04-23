import 'dotenv/config';
import http from 'http';
import mongoose from 'mongoose';
import { Server as SocketIOServer } from 'socket.io';
import { app } from './app.js';
import { initializeSocket } from './sockets/index.js';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SocketData,
} from './types/index.js';

const portRaw = process.env.PORT;
const port = portRaw ? Number(portRaw) : 3001;
const mongoUriEnv = process.env.MONGO_URI;
const corsOriginEnv = process.env.CORS_ORIGIN;

if (!mongoUriEnv) {
  throw new Error('MONGO_URI environment variable is required');
}
if (!corsOriginEnv) {
  throw new Error('CORS_ORIGIN environment variable is required');
}

const mongoUri: string = mongoUriEnv;
const corsOrigin: string = corsOriginEnv;

const httpServer = http.createServer(app);

const io = new SocketIOServer<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>(httpServer, {
  cors: {
    origin: corsOrigin,
    credentials: true,
  },
});

initializeSocket(io);

async function start(): Promise<void> {
  try {
    await mongoose.connect(mongoUri);
    console.log('mongo connected');

    httpServer.listen(port, () => {
      console.log(`http listening on ${port}`);
    });
  } catch (err) {
    console.error('Failed to start server', err);
    process.exit(1);
  }
}

void start();
