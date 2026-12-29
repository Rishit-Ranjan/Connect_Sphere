import { Schema, model } from 'mongoose';

const supportTicketSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    userName: {
      type: String,
      default: 'Guest',
      trim: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    history: [
      {
        sender: { type: String, enum: ['user', 'bot'] },
        text: { type: String }
      }
    ],
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved'],
      default: 'open'
    }
  },
  { timestamps: true }
);

supportTicketSchema.index({ status: 1, createdAt: -1 });

export default model('SupportTicket', supportTicketSchema);
