import { google } from 'googleapis';

/**
 * Initialize and return the Google OAuth2 client
 * @returns {OAuth2Client} Configured OAuth2 client instance
 */
export const getOAuth2Client = () => {
    const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        process.env.GOOGLE_REDIRECT_URI
    );

    return oauth2Client;
};

/**
 * Get OAuth2 client with credentials set
 * @param {string} refreshToken - User's Google refresh token
 * @returns {OAuth2Client} OAuth2 client with credentials
 */
export const getAuthenticatedClient = (refreshToken) => {
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({
        refresh_token: refreshToken
    });
    return oauth2Client;
};

export default { getOAuth2Client, getAuthenticatedClient };
