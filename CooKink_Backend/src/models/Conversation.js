const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['direct'],
      default: 'direct',
    },
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    participantKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    lastMessageText: {
      type: String,
      default: '',
    },
    lastMessageAt: {
      type: Date,
      default: null,
    },
    unreadCounts: {
      type: Map,
      of: Number,
      default: () => ({}),
    },
  },
  { timestamps: true },
);

conversationSchema.pre('validate', function validateDirectConversation(next) {
  if (this.type !== 'direct') return next();

  const participantIds = Array.isArray(this.participants)
    ? this.participants.map((participant) => String(participant)).filter(Boolean)
    : [];
  const uniqueParticipantIds = Array.from(new Set(participantIds));

  if (uniqueParticipantIds.length !== 2 || participantIds.length !== 2) {
    return next(new Error('Direct conversations require exactly 2 participants'));
  }

  this.participants = uniqueParticipantIds;
  this.participantKey = uniqueParticipantIds.sort().join(':');
  return next();
});

conversationSchema.index({ participants: 1 });
conversationSchema.index({ lastMessageAt: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);
