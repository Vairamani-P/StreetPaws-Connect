import mongoose from 'mongoose';

const pointSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      required: true,
      default: 'Point',
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator(value) {
          return (
            value.length === 2 &&
            value[0] >= -180 &&
            value[0] <= 180 &&
            value[1] >= -90 &&
            value[1] <= 90
          );
        },
        message: 'Coordinates must be [longitude, latitude] within valid ranges',
      },
    },
  },
  { _id: false },
);

const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 3000,
    },
    animalDetails: {
      breed: { type: String, trim: true, maxlength: 80, default: '' },
      color: { type: String, trim: true, maxlength: 80, default: '' },
      ageEstimate: { type: String, trim: true, maxlength: 40, default: '' },
      condition: { type: String, trim: true, maxlength: 200, default: '' },
    },
    category: {
      type: String,
      enum: ['stray', 'injured', 'lost', 'abandoned', 'aggressive', 'other'],
      required: true,
      index: true,
    },
    urgency: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
      index: true,
    },
    location: {
      type: pointSchema,
      required: true,
    },
    address: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    status: {
      type: String,
      enum: ['new', 'verified', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected'],
      default: 'new',
      index: true,
    },
    assignedVolunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String, default: '' },
        altText: { type: String, trim: true, maxlength: 200, default: '' },
      },
    ],
    isPublicLocation: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

reportSchema.index({ location: '2dsphere' });
reportSchema.index({ status: 1, urgency: -1, createdAt: -1 });
reportSchema.index({ title: 'text', description: 'text', address: 'text' });

const Report = mongoose.models.Report || mongoose.model('Report', reportSchema);

export default Report;
