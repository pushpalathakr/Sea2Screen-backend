/**
 * Sea2Screen - Final Backend Server
 * Handles Authentication, Stall Management, Menu, Reviews, and Gallery
 */

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

// --- 1. MODELS ---
const User = require('./models/User'); 
const Stall = require('./models/Stall'); 
const Menu = require('./models/Menu');
const Review = require('./models/Review');
const Photo = require('./models/Photo');
const Order = require('./models/Orders');

// --- 2. MIDDLEWARE ---
// Increased limits to 50mb to support Base64 image uploads for Gallery and Menu
app.use(cors());
app.use(express.json({ limit: '50mb' })); 
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(express.static(__dirname));
// --- 3. DATABASE CONNECTION & AUTO-SEEDING ---
mongoose.connect('mongodb://127.0.0.1:27017/sea2screen')
    .then(async () => {
        console.log("✅ MongoDB Connected: sea2screen database");
        try {
            const superAdminExists = await User.findOne({ userId: 'superadmin' });
            if (!superAdminExists) {
                const superAdmin = new User({
                    userId: 'superadmin',
                    password: '1234', 
                    role: 'Super',
                    phone: '0000000000',
                    address: 'Main Office',
                    license: 'MASTER-001'
                });
                await superAdmin.save();
                console.log("👑 Super Admin created: ID: superadmin / Pass: 1234");
            }
        } catch (seedError) {
            console.error("Error during auto-seeding:", seedError.message);
        }
    })
    .catch(err => console.error("❌ MongoDB Connection Error:", err));

// --- 4. ROOT ROUTE ---
app.get('/', (req, res) => {
    res.send(`
        <div style="font-family: sans-serif; text-align: center; padding-top: 50px;">
            <h1 style="color: #007bff;">🌊 Sea2Screen API is Running</h1>
            <p>Database: MongoDB (sea2screen)</p>
            <p>Status: <span style="color: green; font-weight: bold;">Online</span></p>
            <hr style="width: 50%; margin: 20px auto;">
            <p style="color: #666;">Ready to handle Stalls, Menus, Reviews, and Photos.</p>
        </div>
    `);
});

function normalizeUserId(userId) {
    return String(userId || "").trim().toLowerCase();
}

function isValidUserId(userId) {
    return /^[A-Za-z][A-Za-z0-9]*$/.test(String(userId || "").trim());
}

function isValidPersonName(name) {
    return /^[A-Za-z]+(?: [A-Za-z]+)*$/.test(String(name || "").trim());
}

// --- 5. AUTHENTICATION ROUTES ---
app.post('/api/register', async (req, res) => {
    try {
        const { password, role, license, phone, address } = req.body;
        const userId = normalizeUserId(req.body.userId);
        const name = String(req.body.name || "").trim();
        const email = String(req.body.email || "").trim().toLowerCase();

        if (!isValidUserId(userId)) {
            return res.status(400).json({
                message: "User ID must start with a letter and can contain only letters and numbers."
            });
        }

        if (name && !isValidPersonName(name)) {
            return res.status(400).json({
                message: "Name must contain alphabets only."
            });
        }

        // 1. Validate Password (At least 8 chars, must contain letters and numbers)
        const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;
        if (!passwordRegex.test(password)) {
            return res.status(400).json({ 
                message: "Password must be at least 8 characters long and contain both letters and numbers." 
            });
        }

        // 2. Validate Phone (Exactly 10 digits)
        const phoneRegex = /^\d{10}$/;
        if (phone && !phoneRegex.test(phone)) {
            return res.status(400).json({ message: "Phone number must be exactly 10 digits." });
        }

        // 3. Check for Duplicate User ID
        const existingUser = await User.findOne({ userId });
        if (existingUser) return res.status(400).json({ message: "User ID is already taken. Please try another User ID." });

        // 4. Check for Duplicate License
        if (license) {
            const existingLicense = await User.findOne({ license });
            if (existingLicense) {
                return res.status(400).json({ message: "This License Number is already created." });
            }
        }

        const newUser = new User({ userId, name, email, password, role, license, phone, address });
        await newUser.save();
        res.status(201).json({ message: "Account created successfully!" });

    } catch (err) { 
        res.status(500).json({ message: "Registration Error" }); 
    }
});
app.post('/api/login', async (req, res) => {
    try {
        const { password, role } = req.body;
        const userId = normalizeUserId(req.body.userId);
        const user = await User.findOne({ userId });
        if (!user) {
            return res.status(404).json({ message: "Account not found. Please create the account first." });
        }
        if (user.role !== role) {
            return res.status(403).json({ message: "Please select the correct account type." });
        }
        const isMatch = await user.comparePassword(password);
        if (!isMatch) return res.status(400).json({ message: "Enter a valid user name or password." });
        res.json({ userId: user.userId, username: user.userId, name: user.name, role: user.role });
    } catch (err) { res.status(500).json({ message: "Login Error" }); }
});

app.post('/api/forgot-password', async (req, res) => {
    try {
        const { userId, role, phone, newPassword } = req.body;

        if (!['User', 'Admin'].includes(role)) {
            return res.status(400).json({ message: "Password reset is available only for User and Admin accounts." });
        }

        const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;
        if (!passwordRegex.test(newPassword || "")) {
            return res.status(400).json({
                message: "New password must be at least 8 characters long and contain both letters and numbers."
            });
        }

        const user = await User.findOne({
            userId: String(userId || "").trim().toLowerCase(),
            role,
            phone: String(phone || "").trim()
        });

        if (!user) {
            return res.status(404).json({ message: "Account not found. Please check User ID, role, and phone number." });
        }

        user.password = newPassword;
        await user.save();
        res.json({ message: "Password reset successfully. Please login with your new password." });
    } catch (err) {
        res.status(500).json({ message: "Password reset failed." });
    }
});

app.get('/api/user/:id', async (req, res) => {
    try {
        const user = await User.findOne({ userId: req.params.id.toLowerCase() }).select('-password');
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json(user);
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

// --- 6. STALL MANAGEMENT ROUTES ---
app.get('/api/stalls/owner/:ownerId', async (req, res) => {
    try {
        const stalls = await Stall.find({ ownerId: req.params.ownerId });
        res.json(stalls);
    } catch (err) {
        res.status(500).json({ message: "Error fetching owner stalls" });
    }
});

// --- 6. STALL MANAGEMENT ROUTES (FIXED UPDATE ROUTE) ---
app.put('/api/stalls/status/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        // FIX: We use { $set: req.body } so it updates whatever field the frontend sends
        const updatedStall = await Stall.findByIdAndUpdate(
            id, 
            { $set: req.body }, 
            { new: true, runValidators: true }
        );

        if (!updatedStall) {
            return res.status(404).json({ message: "Stall not found" });
        }

        console.log(`✅ Database Updated: Stall ${id} is now ${updatedStall.status}`);
        res.json(updatedStall);
    } catch (err) {
        console.error("❌ Update Error:", err.message);
        res.status(500).json({ message: "Update failed", error: err.message });
    }
});
app.post('/api/stalls/add', async (req, res) => {
    try {
        const newStall = new Stall({ ...req.body, status: 'Pending' });
        await newStall.save();
        res.status(201).json({ message: "Stall submitted!", stall: newStall });
    } catch (err) { res.status(500).json({ message: "Failed to create stall." }); }
});

app.get('/api/stalls', async (req, res) => {
    try {
        const stalls = await Stall.find({ status: { $ne: 'Deleted' } });
        res.json(stalls);
    } catch (err) { res.status(500).json({ message: "Error fetching stalls" }); }
});

app.get('/api/stalls/:id', async (req, res) => {
    try {
        const stall = await Stall.findById(req.params.id);
        res.json(stall);
    } catch (err) { res.status(500).json({ message: "Stall not found" }); }
});

app.put('/api/stalls/info/:id', async (req, res) => {
    try {
        const { time, description } = req.body;
        await Stall.findByIdAndUpdate(req.params.id, { time, description });
        res.json({ message: "Stall info updated" });
    } catch (err) { res.status(500).json({ message: "Update failed" }); }
});

app.delete('/api/stalls/:id', async (req, res) => {
    try {
        const stallId = req.params.id;
        const deletedStall = await Stall.findByIdAndDelete(stallId);
        if (!deletedStall) return res.status(404).json({ message: "Stall not found in database." });

        await Review.deleteMany({ stallId: stallId });
        await Photo.deleteMany({ stallId: stallId });
        await Menu.deleteMany({ stallId: stallId });

        res.status(200).json({ message: "Stall and associated data deleted." });
    } catch (err) {
        console.error("Backend Delete Error:", err);
        res.status(500).json({ message: "Internal Server Error during deletion." });
    }
});

// --- 7. MENU ROUTES ---
app.get('/api/menu', async (req, res) => {
    try {
        const allItems = await Menu.find({});
        res.json(allItems);
    } catch (err) {
        res.status(500).json({ message: "Server error fetching menu" });
    }
});

app.get('/api/menu/:stallId', async (req, res) => {
    try {
        const items = await Menu.find({ stallId: req.params.stallId });
        res.json(items);
    } catch (err) { 
        res.status(500).json({ message: "Error fetching menu" }); 
    }
});

app.post('/api/menu', async (req, res) => {
    try {
        const newItem = new Menu(req.body); 
        await newItem.save();
        res.status(201).json(newItem);
    } catch (err) { res.status(500).json({ message: "Error adding menu item" }); }
});

app.delete('/api/menu/:id', async (req, res) => {
    try {
        const itemId = req.params.id;
        const deletedItem = await Menu.findByIdAndDelete(itemId);
        if (!deletedItem) return res.status(404).json({ message: "Menu item not found." });
        res.status(200).json({ message: "Item deleted successfully from menu." });
    } catch (err) {
        console.error("Menu Delete Error:", err);
        res.status(500).json({ message: "Server error during menu deletion." });
    }
});

// --- 8. REVIEW ROUTES ---
app.get('/api/reviews/:stallId', async (req, res) => {
    try {
        const reviews = await Review.find({ stallId: req.params.stallId }).sort({ date: -1 });
        res.json(reviews);
    } catch (err) { res.status(500).json({ message: "Error fetching reviews" }); }
});

app.post('/api/reviews', async (req, res) => {
    try {
        const newReview = new Review(req.body);
        await newReview.save();
        res.status(201).json(newReview);
    } catch (err) { res.status(500).json({ message: "Error saving review" }); }
});

// --- 9. PHOTO GALLERY ROUTES ---
app.get('/api/photos/:stallId', async (req, res) => {
    try {
        const photos = await Photo.find({ stallId: req.params.stallId });
        res.json(photos);
    } catch (err) { res.status(500).json({ message: "Error fetching photos" }); }
});

app.post('/api/photos', async (req, res) => {
    try {
        const newPhoto = new Photo(req.body);
        await newPhoto.save();
        res.status(201).json(newPhoto);
    } catch (err) { res.status(500).json({ message: "Error uploading photo" }); }
});

app.delete('/api/photos/:id', async (req, res) => {
    try {
        const photoId = req.params.id;
        const deletedPhoto = await Photo.findByIdAndDelete(photoId);
        if (!deletedPhoto) return res.status(404).json({ message: "Photo not found" });
        res.status(200).json({ message: "Photo deleted successfully" });
    } catch (err) {
        console.error("Error deleting photo:", err);
        res.status(500).json({ message: "Server error during deletion" });
    }
});

// --- 10. ORDER ROUTES ---
app.post('/api/orders', async (req, res) => {
    try {
        const orderPayload = { ...req.body };
        const cleanOwnerId = (value) => {
            const cleaned = String(value || "").toLowerCase().trim();
            return cleaned && cleaned !== "undefined" && cleaned !== "null" && cleaned !== "admin"
                ? cleaned
                : "";
        };

        let finalOwnerId = cleanOwnerId(orderPayload.ownerId);
        if (mongoose.Types.ObjectId.isValid(orderPayload.stallId)) {
            const stall = await Stall.findById(orderPayload.stallId);
            finalOwnerId = cleanOwnerId(stall && stall.ownerId) || finalOwnerId;
        }

        orderPayload.ownerId = finalOwnerId || "superadmin";

        const newOrder = new Order(orderPayload);
        await newOrder.save();
        res.status(201).json({ message: "Order placed successfully!" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server Error: Could not save order" });
    }
});

app.get('/api/orders/owner/:ownerId', async (req, res) => {
    try {
        const orders = await Order.find({ ownerId: req.params.ownerId }).sort({ createdAt: -1 });
        res.json(orders);
    } catch (err) {
        res.status(500).json({ message: "Error fetching orders" });
    }
});

app.get('/api/orders/user/:userName', async (req, res) => {
    try {
        const orders = await Order.find({ customerName: req.params.userName }).sort({ createdAt: -1 });
        res.json(orders);
    } catch (err) {
        res.status(500).json({ message: "Error fetching user orders" });
    }
});

app.get('/api/orders/customer/:name', async (req, res) => {
    try {
        const orders = await Order.find({ customerName: req.params.name }).sort({ createdAt: -1 });
        res.json(orders);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.put('/api/orders/:id', async (req, res) => {
    try {
        const { status } = req.body; 
        const updatedOrder = await Order.findByIdAndUpdate(
            req.params.id,
            { status: status },
            { new: true }
        );
        res.json(updatedOrder);
    } catch (err) {
        res.status(500).send("Error updating order");
    }
});

app.delete('/api/orders/:id', async (req, res) => {
    try {
        await Order.findByIdAndDelete(req.params.id);
        res.json({ message: "Order deleted successfully" });
    } catch (err) {
        res.status(500).send("Error deleting order");
    }
});
app.get('/api/orders/all', async (req, res) => {
    try {
        const orders = await Order.find({}).sort({ createdAt: -1 });
        res.json(orders);
    } catch (err) {
        res.status(500).json({ message: "Error" });
    }
});

// This handles the routing so that if you refresh the page, it doesn't 404
app.get('/manage_stall', (req, res) => {
    res.sendFile(path.join(__dirname, 'manage_stall.html'));
});

// --- 11. START SERVER ---
const PORT = 5000;
app.listen(PORT, () => {
    console.log(`🚀 Sea2Screen Backend running on http://localhost:${PORT}`);
});
