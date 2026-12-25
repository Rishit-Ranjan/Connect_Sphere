// models/RoomMessage.js
import { Schema, model } from 'mongoose';

const roomMessageSchema = new Schema(
  {
    roomId: {
      type: Schema.Types.ObjectId,
      ref: 'Room',
      required: true
    },
    sender: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    text: {
      type: String,
      default: '',
      trim: true
    },
    attachment: {
      filename: { type: String, default: '' },
      originalName: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      size: { type: Number, default: 0 }
    }
  },
  { timestamps: true }
);

roomMessageSchema.index({ roomId: 1, createdAt: 1 });

export default model('RoomMessage', roomMessageSchema);
