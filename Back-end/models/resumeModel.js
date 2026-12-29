const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: 'active',
    },
    storageId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    filename: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
      enum: ['application/pdf'],
    },
    size: {
      type: Number,
      required: true,
      min: 1,
    },
    uploadedAt: {
      type: Date,
      required: true,
    },
    uploadedBy: {
      type: String,
      required: true,
    },
  },
  { collection: 'resumes' }
);

module.exports = mongoose.model('Resume', resumeSchema);
