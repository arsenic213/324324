const express = require('express');
const cors = require('cors');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// In-memory storage (use a database in production)
const pendingLinks = {}; // { verificationBot: { websiteUserId, minecraftUsername, expires } }
const linkedAccounts = {}; // { websiteUserId: minecraftUsername }

// List of verification bots (your Minecraft accounts)
const verificationBots = [
    'ArhcivePedro'
    // Add all your accounts here
];

// Admin key (change this to something secure!)
const ADMIN_KEY = 'your-secret-admin-key';

// Routes
app.get('/', (req, res) => {
    res.redirect('/link.html');
});

// Start the linking process
app.post('/api/start-link', (req, res) => {
    const { websiteUserId, minecraftUsername, isBedrock } = req.body;
    
    if (!websiteUserId || !minecraftUsername) {
        return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Assign a random verification bot
    const verificationBot = verificationBots[Math.floor(Math.random() * verificationBots.length)];
    
    // Store the pending link with a 10-minute expiration
    pendingLinks[verificationBot] = {
        websiteUserId,
        minecraftUsername,
        isBedrock,
        expires: Date.now() + 10 * 60 * 1000 // 10 minutes
    };
    
    console.log(`Link request started for ${minecraftUsername} (${isBedrock ? 'Bedrock' : 'Java'}) -> User ID: ${websiteUserId} using bot ${verificationBot}`);
    res.json({ success: true, verificationBot });
});

// Check if a link has been completed
app.get('/api/check-link', (req, res) => {
    const { websiteUserId } = req.query;
    
    if (!websiteUserId) {
        return res.status(400).json({ error: 'Missing websiteUserId' });
    }
    
    // Check if this user has a linked account
    if (linkedAccounts[websiteUserId]) {
        res.json({ linked: true, minecraftUsername: linkedAccounts[websiteUserId] });
    } else {
        res.json({ linked: false });
    }
});

// ADMIN ENDPOINT: Manually verify a TPA request
app.post('/api/admin/verify-tpa', (req, res) => {
    const { adminKey, verificationBot, minecraftUsername } = req.body;
    
    // Simple admin key check
    if (adminKey !== ADMIN_KEY) {
        return res.status(403).json({ error: 'Unauthorized' });
    }
    
    const pendingLink = pendingLinks[verificationBot];
    
    // Check if there's a pending link for this verification bot
    if (!pendingLink || pendingLink.expires < Date.now()) {
        return res.status(404).json({ error: 'No pending link found or link expired' });
    }
    
    // Optional: Check if the username matches
    if (pendingLink.minecraftUsername.toLowerCase() !== minecraftUsername.toLowerCase()) {
        return res.status(400).json({ error: 'Username mismatch' });
    }
    
    // Link the accounts
    linkedAccounts[pendingLink.websiteUserId] = minecraftUsername;
    
    // Remove the pending link
    delete pendingLinks[verificationBot];
    
    console.log(`Account linked: ${minecraftUsername} -> User ID: ${pendingLink.websiteUserId}`);
    res.json({ success: true });
});

// ADMIN ENDPOINT: Get all pending links
app.get('/api/admin/pending-links', (req, res) => {
    const { adminKey } = req.query;
    
    // Simple admin key check
    if (adminKey !== ADMIN_KEY) {
        return res.status(403).json({ error: 'Unauthorized' });
    }
    
    // Filter out expired links and format for display
    const activePendingLinks = Object.entries(pendingLinks)
        .filter(([_, data]) => data.expires > Date.now())
        .map(([bot, data]) => ({
            verificationBot: bot,
            minecraftUsername: data.minecraftUsername,
            isBedrock: data.isBedrock,
            websiteUserId: data.websiteUserId,
            expiresIn: Math.round((data.expires - Date.now()) / 1000) + ' seconds'
        }));
    
    res.json({ pendingLinks: activePendingLinks });
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Link page: http://localhost:${PORT}/link.html`);
    console.log(`Admin panel: http://localhost:${PORT}/admin.html`);
});
