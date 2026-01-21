const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
const PORT = process.env.PORT || 5000;

// --- Configuration ---
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

// GitHub Config
const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;

// Simple in-memory store for the user (for demo purposes)
let currentUser = null;

// --- Middleware ---
app.use(cors());
app.use(express.json());

// --- 1. HEALTH CHECK ---
app.get('/', (req, res) => {
    res.send('alive');
});

// --- 2. AUTHENTICATION ROUTES ---

// Step A: Redirect user to GitHub
app.get('/auth/github', (req, res) => {
    const redirectUri = `https://github.com/login/oauth/authorize?client_id=${GITHUB_CLIENT_ID}`;
    res.redirect(redirectUri);
});

// Step B: GitHub calls this back with a special "code"
app.get('/auth/github/callback', async (req, res) => {
    const { code } = req.query;

    if (!code) {
        return res.status(400).send("No code provided by GitHub");
    }

    try {
        // 1. Exchange the code for an Access Token
        const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                client_id: GITHUB_CLIENT_ID,
                client_secret: GITHUB_CLIENT_SECRET,
                code: code
            })
        });

        const tokenData = await tokenResponse.json();
        const accessToken = tokenData.access_token;

        if (!accessToken) {
            return res.status(400).send("Failed to get access token");
        }

        // 2. Use the token to fetch User Profile
        const userResponse = await fetch('https://api.github.com/user', {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });

        const userData = await userResponse.json();

        // 3. Save user to memory (for this demo)
        currentUser = {
            _id: userData.id,
            username: userData.login,
            name: userData.name,
            avatar: userData.avatar_url,
            email: userData.email
        };

        // 4. Redirect back to a success page or the home route
        res.redirect('/auth/user'); 

    } catch (error) {
        console.error("Auth Error:", error);
        res.status(500).send("Authentication failed");
    }
});

// Step C: Check who is logged in
app.get('/auth/user', (req, res) => {
    if (currentUser) {
        res.json({ 
            status: "authenticated", 
            user: currentUser 
        });
    } else {
        res.status(401).json({ 
            status: "unauthenticated", 
            message: "Not authenticated" 
        });
    }
});

app.get('/auth/logout', (req, res) => {
    currentUser = null;
    res.json({ message: "Logged out" });
});

// --- 3. MISTRAL ROUTE (Placeholder) ---
app.post('/mistral/template', (req, res) => {
    res.json({ message: "Mistral endpoint ready" });
});

// --- 4. GEMINI TEMPLATE GENERATOR ---
app.post('/gemini/template', async (req, res) => {
    try {
        const { prompt } = req.body;
        if (!prompt) return res.status(400).json({ error: "Prompt is required" });

        console.log(`Generating template for: ${prompt}`);
        
        const systemInstruction = `
            You are an expert software architect. 
            The user wants: "${prompt}". 
            Generate a technical response that includes:
            1. A brief explanation of the architecture.
            2. A list of necessary files.
            3. The key code snippets for the main entry file.
            Format the response clearly.
        `;

        const result = await model.generateContent(systemInstruction);
        const response = await result.response;
        const text = response.text();

        res.json({
            prompts: [text], 
            uiPrompts: [`User requested: ${prompt}`] 
        });

    } catch (error) {
        console.error("Template Error:", error);
        res.status(500).json({ error: "Failed to generate template" });
    }
});

// --- 5. GEMINI CHAT ---
app.post('/gemini/chat', async (req, res) => {
    try {
        const { contents } = req.body;
        if (!contents || !Array.isArray(contents)) {
            return res.status(400).json({ error: "Invalid request body." });
        }

        const result = await model.generateContent({ contents });
        const response = await result.response;
        const text = response.text();

        res.json({ response: text });

    } catch (error) {
        console.error("Chat Error:", error);
        res.status(500).json({ error: "Failed to generate chat response" });
    }
});

// --- Start Server ---
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});