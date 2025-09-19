// server.js
const express = require('express');
const fetch = require('node-fetch'); // <-- Fix for fetch issue
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const PORT = 3000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Load environment variables
const { CLIENT_ID, CLIENT_SECRET, REDIRECT_URI } = process.env;

console.log("Loaded CLIENT_ID:", CLIENT_ID);
console.log("Loaded REDIRECT_URI:", REDIRECT_URI);

// Google login endpoint
app.get('/login', (req, res) => {
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(
    REDIRECT_URI
  )}&response_type=code&scope=openid%20email%20profile&prompt=select_account`;

  console.log("Redirecting user to:", authUrl);
  res.redirect(authUrl);
});

// Google callback endpoint
app.get('/callback', async (req, res) => {
  const code = req.query.code;

  console.log('Authorization Code received:', code);

  if (!code) {
    return res.status(400).json({ error: 'Authorization code missing' });
  }

  try {
    // Exchange authorization code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenResponse.json();

    // Check if Google returned an error
    if (tokenData.error) {
      console.error('Google Token Exchange Error:', tokenData.error);
      return res.status(400).json({ error: tokenData.error });
    }

    // Extract ID token
    const idToken = tokenData.id_token;
    console.log("SUCCESS! Google ID Token:", idToken);

    // Send back token to frontend
    return res.json({ idToken });
  } catch (error) {
    console.error('Error exchanging code:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Login URL: http://localhost:${PORT}/login`);
});
