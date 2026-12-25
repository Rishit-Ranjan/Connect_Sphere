// Resource.js
import { Schema, model } from 'mongoose';

const resourceSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    category: {
      type: String,
      default: '',
      trim: true
    },
    fileType: {
      type: String,
      default: '',
      trim: true
    },
    fileSize: {
      type: String,
      default: '',
      trim: true
    },
    originalName: {
      type: String,
      required: true,
      trim: true
    },
    storageName: {
      type: String,
      required: true,
      unique: true,
      sparse: true
    },
    downloadCount: {
      type: Number,
      default: 0
    },
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { timestamps: true }
);

resourceSchema.index({ createdAt: -1 });

export default model('Resource', resourceSchema);
