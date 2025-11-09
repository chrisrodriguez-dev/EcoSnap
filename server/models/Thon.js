const mongoose = require('mongoose');

const thonSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    endDate: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

thonSchema.pre('save', function (next) {
  if (this.host && Array.isArray(this.participants)) {
    const hostId = this.host.toString();
    if (!this.participants.some((id) => id.toString() === hostId)) {
      this.participants.push(this.host);
    }
  }
  next();
});

module.exports = mongoose.model('Thon', thonSchema);
