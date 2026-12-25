import { Schema, model } from 'mongoose';

const eventSchema = new Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  category: { type: String, default: 'General', trim: true },
  startAt: { type: Date, required: true },
  endAt: { type: Date },
  location: { type: String, trim: true, default: '' },
  registrationUrl: { type: String, trim: true, default: '' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  rejectionReason: { type: String, trim: true, default: '' },
  reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date }
}, { timestamps: true });

eventSchema.index({ status: 1, startAt: 1 });
eventSchema.index({ createdBy: 1, createdAt: -1 });

export default model('Event', eventSchema);
