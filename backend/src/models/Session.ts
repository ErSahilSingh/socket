import mongoose, { Schema } from 'mongoose';

const sessionSchema = new Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  createdAt: { type: Date, required: true },
  editorContent: { type: String, default: '' },
});

export const SessionModel =
  mongoose.models.Session ?? mongoose.model('Session', sessionSchema);
