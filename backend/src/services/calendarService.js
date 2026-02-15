import { google } from 'googleapis';
import { getAuthenticatedClient } from '../utils/googleClient.js';
import User from '../models/User.js';

/**
 * Create a Google Calendar event for a user
 * @param {string} userId - User ID
 * @param {Object} eventData - Event data
 * @returns {Promise<Object>} Created calendar event
 */
export const createCalendarEvent = async (userId, eventData) => {
  try {
    console.log(`📅 Starting calendar sync for user: ${userId}`);
    console.log(`📅 Event data:`, { 
      name: eventData.name, 
      startDate: eventData.startDate, 
      endDate: eventData.endDate 
    });
    
    // Get user with refresh token
    const user = await User.findById(userId).select('+googleRefreshToken');
    
    if (!user) {
      console.error(`❌ User not found: ${userId}`);
      throw new Error('User not found');
    }

    // Check if user has connected Google Calendar
    if (!user.googleCalendarConnected || !user.googleRefreshToken) {
      console.log(`⚠️ User ${userId} has not connected Google Calendar - skipping sync`);
      console.log(`   googleCalendarConnected: ${user.googleCalendarConnected}`);
      console.log(`   hasRefreshToken: ${!!user.googleRefreshToken}`);
      return null; // Don't fail registration if calendar not connected
    }

    console.log(`✓ User has connected Google Calendar, proceeding with sync...`);

    // Get authenticated OAuth2 client
    const oauth2Client = getAuthenticatedClient(user.googleRefreshToken);
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    // Prepare calendar event
    const calendarEvent = {
      summary: eventData.title || eventData.name,
      description: eventData.description || `Event: ${eventData.title || eventData.name}`,
      location: eventData.location || '',
      start: {
        dateTime: new Date(eventData.startDate).toISOString(),
        timeZone: 'Africa/Cairo' // Adjust to your timezone
      },
      end: {
        dateTime: new Date(eventData.endDate).toISOString(),
        timeZone: 'Africa/Cairo'
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'email', minutes: 24 * 60 }, // 1 day before
          { method: 'popup', minutes: 60 }, // 1 hour before
          { method: 'popup', minutes: 30 }  // 30 minutes before
        ]
      },
      colorId: '9' // Blue color for events
    };

    // Add additional fields if available
    if (eventData.type) {
      calendarEvent.description += `\n\nType: ${eventData.type}`;
    }
    if (eventData.price !== undefined && eventData.price !== null) {
      calendarEvent.description += `\n\nPrice: ${eventData.price > 0 ? `$${eventData.price}` : 'Free'}`;
    }

    // Create the event
    console.log(`📤 Sending event to Google Calendar API...`);
    const response = await calendar.events.insert({
      calendarId: 'primary',
      resource: calendarEvent
    });

    console.log(`✅ Calendar event created successfully!`);
    console.log(`   Event ID: ${response.data.id}`);
    console.log(`   HTML Link: ${response.data.htmlLink}`);
    
    return {
      calendarEventId: response.data.id,
      htmlLink: response.data.htmlLink
    };
  } catch (error) {
    console.error('❌ Error creating calendar event:', error.message);
    console.error('   Full error:', error);
    
    // If token is invalid or revoked, disconnect user's calendar
    if (error.message?.includes('invalid_grant') || error.message?.includes('Token has been expired or revoked')) {
      console.log(`⚠️ Disconnecting Google Calendar for user ${userId} due to invalid token`);
      await User.findByIdAndUpdate(userId, {
        googleCalendarConnected: false,
        googleRefreshToken: undefined
      });
    }
    
    // Don't throw - we don't want calendar sync failures to break event registration
    return null;
  }
};

/**
 * Update a Google Calendar event
 * @param {string} userId - User ID
 * @param {string} calendarEventId - Google Calendar event ID
 * @param {Object} eventData - Updated event data
 * @returns {Promise<Object>} Updated calendar event
 */
export const updateCalendarEvent = async (userId, calendarEventId, eventData) => {
  try {
    const user = await User.findById(userId).select('+googleRefreshToken');
    
    if (!user?.googleCalendarConnected || !user?.googleRefreshToken) {
      return null;
    }

    const oauth2Client = getAuthenticatedClient(user.googleRefreshToken);
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    const calendarEvent = {
      summary: eventData.title || eventData.name,
      description: eventData.description || `Event: ${eventData.title || eventData.name}`,
      location: eventData.location || '',
      start: {
        dateTime: new Date(eventData.startDate).toISOString(),
        timeZone: 'Africa/Cairo'
      },
      end: {
        dateTime: new Date(eventData.endDate).toISOString(),
        timeZone: 'Africa/Cairo'
      }
    };

    const response = await calendar.events.update({
      calendarId: 'primary',
      eventId: calendarEventId,
      resource: calendarEvent
    });

    console.log(`✅ Calendar event updated for user ${userId}: ${calendarEventId}`);
    return response.data;
  } catch (error) {
    console.error('Error updating calendar event:', error.message);
    return null;
  }
};

/**
 * Delete a Google Calendar event
 * @param {string} userId - User ID
 * @param {string} calendarEventId - Google Calendar event ID
 * @returns {Promise<boolean>} Success status
 */
export const deleteCalendarEvent = async (userId, calendarEventId) => {
  try {
    if (!calendarEventId) {
      return false;
    }

    const user = await User.findById(userId).select('+googleRefreshToken');
    
    if (!user?.googleCalendarConnected || !user?.googleRefreshToken) {
      return false;
    }

    const oauth2Client = getAuthenticatedClient(user.googleRefreshToken);
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    await calendar.events.delete({
      calendarId: 'primary',
      eventId: calendarEventId
    });

    console.log(`✅ Calendar event deleted for user ${userId}: ${calendarEventId}`);
    return true;
  } catch (error) {
    console.error('Error deleting calendar event:', error.message);
    return false;
  }
};

export default {
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent
};
