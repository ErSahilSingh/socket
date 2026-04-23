import { useEffect, useRef, useState } from 'react';
import type { Message, SessionUser } from '../types/index.js';
import {
  socket,
  connectSocket,
  disconnectSocket,
} from '../services/socket.js';

function parseMessage(raw: Message): Message {
  return {
    ...raw,
    timestamp:
      raw.timestamp instanceof Date
        ? raw.timestamp
        : new Date(String(raw.timestamp)),
  };
}

function parseSessionUser(raw: SessionUser): SessionUser {
  return {
    ...raw,
    joinedAt:
      raw.joinedAt instanceof Date
        ? raw.joinedAt
        : new Date(String(raw.joinedAt)),
  };
}

function lookupName(users: SessionUser[], userId: string) {
  return users.find((u) => u.userId === userId)?.username ?? 'Someone';
}

// wires one room to the shared socket client (socket.ts)
export function useSocket(
  sessionId: string | undefined,
  username: string,
  userId: string,
) {
  const socketRef = useRef(socket);
  const usersRef = useRef<SessionUser[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [users, setUsers] = useState<SessionUser[]>([]);
  const [editorContent, setEditorContent] = useState('');
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [isConnected, setIsConnected] = useState(socket.connected);

  usersRef.current = users;

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    const roomId = sessionId;
    const s = socketRef.current;

    function onConnect() {
      setIsConnected(true);
    }

    function onDisconnect() {
      setIsConnected(false);
    }

    function onSessionHistory(data: {
      messages: Message[];
      editorContent: string;
      users: SessionUser[];
    }) {
      const nextUsers = data.users.map(parseSessionUser);
      setMessages(data.messages.map(parseMessage));
      setEditorContent(data.editorContent);
      setUsers(nextUsers);
    }

    function onNewMessage(message: Message) {
      setMessages((prev) => [...prev, parseMessage(message)]);
    }

    function onUserJoined(data: {
      user: SessionUser;
      users: SessionUser[];
    }) {
      setUsers(data.users.map(parseSessionUser));
      const sys: Message = {
        id: crypto.randomUUID(),
        sessionId: roomId,
        userId: data.user.userId,
        username: data.user.username,
        content: `${data.user.username} joined`,
        type: 'system',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, sys]);
    }

    function onUserLeft(data: { userId: string; users: SessionUser[] }) {
      const leftName = lookupName(usersRef.current, data.userId);
      setUsers(data.users.map(parseSessionUser));
      const sys: Message = {
        id: crypto.randomUUID(),
        sessionId: roomId,
        userId: data.userId,
        username: leftName,
        content: `${leftName} left`,
        type: 'system',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, sys]);
    }

    function onPresenceUpdate(next: SessionUser[]) {
      setUsers(next.map(parseSessionUser));
    }

    function onTypingUsers(usernames: string[]) {
      setTypingUsers(usernames);
    }

    function onError(data: { message: string }) {
      console.error(data.message);
    }

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('session_history', onSessionHistory);
    s.on('new_message', onNewMessage);
    s.on('user_joined', onUserJoined);
    s.on('user_left', onUserLeft);
    s.on('presence_update', onPresenceUpdate);
    s.on('typing_users', onTypingUsers);
    s.on('error', onError);

    connectSocket();
    s.emit('join_session', { sessionId: roomId, username, userId });

    return () => {
      s.emit('leave_session', { sessionId: roomId, userId });
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      s.off('session_history', onSessionHistory);
      s.off('new_message', onNewMessage);
      s.off('user_joined', onUserJoined);
      s.off('user_left', onUserLeft);
      s.off('presence_update', onPresenceUpdate);
      s.off('typing_users', onTypingUsers);
      s.off('error', onError);
      disconnectSocket();
      setTypingUsers([]);
    };
  }, [sessionId, username, userId]);

  return {
    messages,
    users,
    editorContent,
    typingUsers,
    isConnected,
  };
}
