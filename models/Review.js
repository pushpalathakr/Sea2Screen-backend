const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    // THE LINK: Connects this review to a specific stall
    stallId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Stall', 
        required: true 
    },
    userName: { 
        type: String, 
        required: true 
    },
    stars: { 
        type: Number, 
        required: true, 
        min: 1, 
        max: 5 
    },
    comment: { 
        type: String, 
        required: true 
    },
    date: { 
        type: Date, 
        default: Date.now 
    }
});

// Indexing stallId makes fetching reviews for a specific stall instant
reviewSchema.index({ stallId: 1 });

module.exports = mongoose.model('Review', reviewSchema);