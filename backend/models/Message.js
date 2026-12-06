const mongoose = require('mongoose');

const sourceCitationSchema = new mongoose.Schema(
  {
    documentId: { type: String, default: '' },
    fileName: { type: String, required: true },
    vehicleModel: { type: String, default: 'Hyundai' },
    pageNumber: { type: Number, required: true },
    excerpt: { type: String, default: '' },
    score: { type: Number, default: 0 },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema({
  conversationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true,
    index: true,
  },
  role: {
    type: String,
    enum: ['user', 'assistant'],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  sources: {
    type: [sourceCitationSchema],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

messageSchema.index({ conversationId: 1, createdAt: 1 });

module.exports = mongoose.model('Message', messageSchema);
