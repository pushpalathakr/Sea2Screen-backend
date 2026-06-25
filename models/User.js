const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    userId: { 
        type: String, 
        required: true, 
        unique: true,
        trim: true,
        lowercase: true // Ensures "Admin" and "admin" are treated as the same ID
    },
    name: {
        type: String,
        trim: true,
        default: ""
    },
    email: {
        type: String,
        trim: true,
        lowercase: true,
        default: ""
    },
    password: { 
        type: String, 
        required: true 
    },
    role: { 
        type: String, 
        required: true, 
        enum: ['User', 'Admin', 'Super'],
        default: 'User'
    },
    
    // Physical/Admin Info
    license: { type: String, trim: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    
    createdAt: { type: Date, default: Date.now }
});

// --- 1. PASSWORD ENCRYPTION (Pre-Save Hook) ---
/**
 * Automatically hashes the password before saving to the database.
 * Note: No 'next' parameter is used because this is an async function.
 */
userSchema.pre('save', async function() {
    // Only hash the password if it has been modified or is new
    if (!this.isModified('password')) return;

    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
    } catch (error) {
        // Throwing error inside async pre-save stops the save process
        throw new Error(error);
    }
});

// --- 2. HELPER METHOD TO COMPARE PASSWORD ---
/**
 * Compares a plain text password with the hashed password in the DB.
 * Used in server.js during the login process.
 */
userSchema.methods.comparePassword = async function(candidatePassword) {
    try {
        return await bcrypt.compare(candidatePassword, this.password);
    } catch (error) {
        throw new Error(error);
    }
};

module.exports = mongoose.model('User', userSchema);
