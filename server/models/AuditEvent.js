import mongoose from 'mongoose';

const auditEventSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    action: {
      type: String,
      enum: [
        'report.status_changed',
        'report.assigned',
        'report.unassigned',
        'user.updated',
      ],
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      enum: ['report', 'user'],
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 240,
    },
  },
  { timestamps: true },
);

auditEventSchema.index({ createdAt: -1 });

const AuditEvent =
  mongoose.models.AuditEvent || mongoose.model('AuditEvent', auditEventSchema);

export default AuditEvent;
