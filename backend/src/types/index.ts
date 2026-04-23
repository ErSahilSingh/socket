export interface Session {
  id: string;
  name: string;
  createdAt: Date;
  editorContent: string;
  messages: Message[];
  users: SessionUser[];
}

export interface SessionUser {
  socketId: string;
  userId: string;
  username: string;
  status: 'online' | 'offline';
  joinedAt: Date;
}

export interface Message {
  id: string;
  sessionId: string;
  userId: string;
  username: string;
  content: string;
  type: 'chat' | 'system';
  timestamp: Date;
}

export interface EditorUpdate {
  sessionId: string;
  content: string;
  userId: string;
  timestamp: number;
}

export interface ClientToServerEvents {
  join_session: (data: {
    sessionId: string;
    username: string;
    userId: string;
  }) => void;
  leave_session: (data: { sessionId: string; userId: string }) => void;
  send_message: (data: {
    sessionId: string;
    content: string;
    userId: string;
    username: string;
  }) => void;
  editor_update: (data: EditorUpdate) => void;
  typing_start: (data: { sessionId: string; username: string }) => void;
  typing_stop: (data: { sessionId: string; username: string }) => void;
}

export interface SocketData {
  userId?: string;
  sessionId?: string;
}

export interface ServerToClientEvents {
  user_joined: (data: {
    user: SessionUser;
    users: SessionUser[];
  }) => void;
  user_left: (data: { userId: string; users: SessionUser[] }) => void;
  new_message: (message: Message) => void;
  editor_synced: (data: EditorUpdate) => void;
  presence_update: (users: SessionUser[]) => void;
  session_history: (data: {
    messages: Message[];
    editorContent: string;
    users: SessionUser[];
  }) => void;
  typing_users: (usernames: string[]) => void;
  error: (data: { message: string }) => void;
}
