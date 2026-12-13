import mongoose from 'mongoose';

const reportStatusHistorySchema = new mongoose.Schema(
  {
    report: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Report',
      required: true,
      index: true,
    },
    previousStatus: {
      type: String,
      enum: ['new', 'verified', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected'],
      default: null,
    },
    newStatus: {
      type: String,
      enum: ['new', 'verified', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected'],
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    actorType: {
      type: String,
      enum: ['user', 'system'],
      default: 'user',
    },
    note: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
  },
  { timestamps: true },
);

reportStatusHistorySchema.index({ report: 1, createdAt: -1 });

const ReportStatusHistory =
  mongoose.models.ReportStatusHistory ||
  mongoose.model('ReportStatusHistory', reportStatusHistorySchema);

export default ReportStatusHistory;
