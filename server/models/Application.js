const mongoose = require('mongoose');

// Every status an application can have, in the order a student moves through them.
const STATUSES = ['Saved', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];

// A new application may only start at one of these.
const STARTING_STATUSES = ['Saved', 'Applied'];

// Which status each status may move to next.
// Offer and Rejected are final, so they have no next status.
const TRANSITIONS = {
  Saved: ['Applied', 'Rejected'],
  Applied: ['Assessment', 'Interview', 'Rejected'],
  Assessment: ['Interview', 'Rejected'],
  Interview: ['Offer', 'Rejected'],
  Offer: [],
  Rejected: [],
};

// True if an application may move from one status to another.
function canTransition(from, to) {
  const allowed = TRANSITIONS[from] || [];
  return allowed.includes(to);
}

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: [100, 'Company must be at most 100 characters'],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: [100, 'Role must be at most 100 characters'],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Status must be one of: ' + STATUSES.join(', ') },
      default: 'Saved',
    },
    deadline: { type: Date, default: null },
    appliedDate: { type: Date, default: null },
    jobUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        // Empty is fine; otherwise it must be a web link.
        validator: (value) => !value || /^https?:\/\/\S+$/i.test(value),
        message: 'Job URL must start with http:// or https://',
      },
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Notes must be at most 2000 characters'],
    },
  },
  { timestamps: true } // adds createdAt and updatedAt
);

const Application = mongoose.model('Application', applicationSchema);

module.exports = { Application, STATUSES, STARTING_STATUSES, TRANSITIONS, canTransition };
