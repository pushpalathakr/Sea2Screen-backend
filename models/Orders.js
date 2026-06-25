const mongoose = require('mongoose'); // <--- ADD THIS LINE

const OrderSchema = new mongoose.Schema({
    items: Array,
    total: Number,
    customerName: String,
    stallId: String,
    ownerId: String,
    status: { type: String, default: 'Pending' }, 
    createdAt: { type: Date, default: Date.now }
});

const Order = mongoose.model('Order', OrderSchema);
module.exports = Order; // <--- Ensure this line is also at the bottom