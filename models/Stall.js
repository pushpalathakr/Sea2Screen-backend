const mongoose = require('mongoose');

const stallSchema = new mongoose.Schema({
    stallName: { type: String, required: true, trim: true },
    location: { type: String, required: true },
    mapLink: {
        type: String,
        trim: true,
        validate: {
            validator: function(v) { return !v || /^(http|https):\/\//.test(v); },
            message: props => `${props.value} is not a valid URL!`
        }
    },
    ownerId: { type: String, required: true },
    imageUrl: { type: String, default: 'hassan_fish_market.jpeg' }, 
    category: { type: String, default: 'Fish' },
    description: { type: String },
    
    // THIS IS THE FIX: Added isOpen field
    isOpen: { 
        type: Boolean, 
        default: null // null means "Follow the Clock", true/false means "Manual Override"
    },

    status: { 
        type: String, 
        enum: ['Pending', 'Approved', 'Rejected', 'Hidden', 'Live', 'Deleted'], 
        default: 'Pending' 
    },
    time: { type: String, default: "9:00 AM - 9:00 PM" },
    priceRange: { type: String, default: "₹₹" },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Stall', stallSchema);
