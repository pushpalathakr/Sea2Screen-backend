const mongoose = require('mongoose');

const menuSchema = new mongoose.Schema({
    // REFERENCE: Links this menu item to a specific Stall document
    stallId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Stall', 
        required: true 
    },
    
    // ITEM DETAILS
    name: { 
        type: String, 
        required: true,
        trim: true 
    },
    price: { 
        type: Number, 
        required: true 
    },
    qty: { 
        type: String, 
        default: "1 Kg" 
    },
    expire: { 
        type: String, 
        default: "Fresh Daily" 
    },
    desc: { 
        type: String, 
        trim: true 
    },
    
    // MEDIA
    img: { 
        type: String, 
        default: 'Bangude_fish.jpeg' // Fallback image name
    },
    
    // LOGIC FLAGS
    isCustom: { 
        type: Boolean, 
        default: true 
    },
    category: { 
        type: String, 
        default: "fish" 
    },
    
    // TIMESTAMP
    createdAt: { 
        type: Date, 
        default: Date.now 
    },
    catchTime: {
        type: Date,
        default: Date.now
    }
});

// Create an index on stallId for faster queries when loading a stall page
menuSchema.index({ stallId: 1 });

const Menu = mongoose.model('Menu', menuSchema);

module.exports = Menu;
