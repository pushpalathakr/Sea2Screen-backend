const mongoose = require('mongoose');

const photoSchema = new mongoose.Schema({
    stallId: { type: mongoose.Schema.Types.ObjectId, ref: 'Stall', required: true },
    imgBase64: { type: String, required: true },
    description: { type: String, default: "Gallery Image" },
    uploadedAt: { type: Date, default: Date.now }
});

// This prevents the "already declared" error if the file is loaded twice
module.exports = mongoose.models.Photo || mongoose.model('Photo', photoSchema);