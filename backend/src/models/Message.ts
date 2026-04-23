import mongoose, { Schema } from 'mongoose';

const messageSchema = new Schema({
  id: { type: String, required: true, unique: true },
  sessionId: { type: String, required: true, index: true },
  userId: { type: String, required: true },
  username: { type: String, required: true },
  content: { type: String, required: true },
  type: { type: String, enum: ['chat', 'system'], required: true },
  timestamp: { type: Date, required: true },
});

export const MessageModel =
  mongoose.models.Message ?? mongoose.model('Message', messageSchema);
