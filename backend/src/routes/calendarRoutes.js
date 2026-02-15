import express from 'express';
import { getOAuth2Client } from '../utils/googleClient.js';
import User from '../models/User.js';

const router = express.Router();

/**
 * @route   GET /auth/google/connect
 * @desc    Initiate Google Calendar OAuth flow
 * @access  Public (userId passed as query param)
 * @query   userId - The user ID to connect to Google Calendar
 */
router.get('/connect', (req, res) => {
    try {
        const { userId } = req.query;

        if (!userId) {
            return res.status(400).json({ 
                success: false, 
                message: 'User ID is required' 
            });
        }

        const oauth2Client = getOAuth2Client();

        // Generate the Google OAuth URL
        const authUrl = oauth2Client.generateAuthUrl({
            access_type: 'offline', // Critical: Get refresh token
            scope: ['https://www.googleapis.com/auth/calendar.events'],
            prompt: 'consent', // Force consent screen to always get refresh token
            state: userId // Pass userId to identify user in callback
        });

        // Redirect user to Google consent screen
        res.redirect(authUrl);
    } catch (error) {
        console.error('Error generating Google auth URL:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to initiate Google Calendar connection',
            error: error.message 
        });
    }
});

/**
 * @route   GET /auth/google/callback
 * @desc    Handle Google OAuth callback
 * @access  Public (called by Google)
 * @query   code - Authorization code from Google
 * @query   state - User ID passed from /connect route
 */
router.get('/callback', async (req, res) => {
    try {
        const { code, state: userId } = req.query;

        if (!code) {
            return res.redirect(`${process.env.CLIENT_URL}/profile?calendar=error&message=no_code`);
        }

        if (!userId) {
            return res.redirect(`${process.env.CLIENT_URL}/profile?calendar=error&message=no_user`);
        }

        const oauth2Client = getOAuth2Client();

        // Exchange authorization code for tokens
        const { tokens } = await oauth2Client.getToken(code);

        // Check if we received a refresh token
        if (!tokens.refresh_token) {
            return res.redirect(`${process.env.CLIENT_URL}/profile?calendar=error&message=no_refresh_token`);
        }

        // Update user with Google Calendar connection
        const user = await User.findById(userId);

        if (!user) {
            console.error(`User not found for calendar connection: ${userId}`);
            return res.redirect(`${process.env.CLIENT_URL}/profile?calendar=error&message=user_not_found`);
        }

        console.log(`Updating calendar connection for user: ${userId}`);
        console.log(`Received refresh token: ${tokens.refresh_token ? 'YES' : 'NO'}`);

        // Store refresh token and mark calendar as connected
        user.googleRefreshToken = tokens.refresh_token;
        user.googleCalendarConnected = true;
        await user.save();

        console.log(`✅ User ${userId} calendar connected successfully`);
        console.log(`googleCalendarConnected: ${user.googleCalendarConnected}`);

        // Redirect to frontend with success
        res.redirect(`${process.env.CLIENT_URL}/profile?calendar=success`);
    } catch (error) {
        console.error('Error in Google Calendar callback:', error);
        res.redirect(`${process.env.CLIENT_URL}/profile?calendar=error&message=token_exchange_failed`);
    }
});

/**
 * @route   POST /auth/google/disconnect
 * @desc    Disconnect Google Calendar
 * @access  Protected (requires userId in body)
 */
router.post('/disconnect', async (req, res) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({ 
                success: false, 
                message: 'User ID is required' 
            });
        }

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }

        // Clear Google Calendar connection
        user.googleCalendarConnected = false;
        user.googleRefreshToken = undefined;
        await user.save();

        res.json({ 
            success: true, 
            message: 'Google Calendar disconnected successfully' 
        });
    } catch (error) {
        console.error('Error disconnecting Google Calendar:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to disconnect Google Calendar',
            error: error.message 
        });
    }
});

export default router;
