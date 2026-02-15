import { useEffect, useRef } from 'react';
import { getMyRegistrations } from '../services/registrationsService';
import { simulateEventReminder24h, simulateEventReminder1h } from '../services/mockNotificationService';

/**
 * Hook to automatically check for registered events and create reminder notifications
 * Creates notifications at 24h and 1h before event start time
 */
export const useEventReminders = (enabled = true) => {
  const intervalRef = useRef(null);
  const processedReminders = useRef(new Set());

  useEffect(() => {
    if (!enabled) return;

    const checkForReminders = async () => {
      try {
        // Get user's registered events
        const response = await getMyRegistrations({ limit: 100 });
        
        if (!response.success || !response.items) {
          console.log('No registered events found for reminders');
          return;
        }

        const now = new Date();
        
        response.items.forEach((registration) => {
          const event = registration.event;
          if (!event || !event.startDate) return;

          const eventStart = new Date(event.startDate);
          const eventId = event._id || event.id;
          
          // Skip past events
          if (eventStart <= now) return;

          const timeDiff = eventStart.getTime() - now.getTime();
          const hoursUntilEvent = timeDiff / (1000 * 60 * 60);

          // 24-hour reminder (between 23.5 and 24.5 hours before)
          const reminder24hKey = `${eventId}_24h`;
          if (hoursUntilEvent >= 23.5 && hoursUntilEvent <= 24.5 && !processedReminders.current.has(reminder24hKey)) {
            console.log(`Creating 24h reminder for event: ${event.title || event.name}`);
            
            simulateEventReminder24h({
              title: event.title || event.name,
              type: event.type,
              location: event.location,
              startDate: event.startDate,
              id: eventId
            });
            
            processedReminders.current.add(reminder24hKey);
          }

          // 1-hour reminder (between 0.5 and 1.5 hours before)
          const reminder1hKey = `${eventId}_1h`;
          if (hoursUntilEvent >= 0.5 && hoursUntilEvent <= 1.5 && !processedReminders.current.has(reminder1hKey)) {
            console.log(`Creating 1h reminder for event: ${event.title || event.name}`);
            
            simulateEventReminder1h({
              title: event.title || event.name,
              type: event.type,
              location: event.location,
              startDate: event.startDate,
              id: eventId
            });
            
            processedReminders.current.add(reminder1hKey);
          }
        });

      } catch (error) {
        console.error('Error checking for event reminders:', error);
      }
    };

    // Check immediately, then every 5 minutes
    checkForReminders();
    intervalRef.current = setInterval(checkForReminders, 5 * 60 * 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [enabled]);

  // Function to manually trigger reminder check (for testing)
  const checkReminders = async () => {
    try {
      const response = await getMyRegistrations({ limit: 100 });
      
      if (!response.success || !response.items) {
        console.log('No registered events found');
        return { success: false, message: 'No registered events found' };
      }

      const now = new Date();
      let remindersCreated = 0;
      
      response.items.forEach((registration) => {
        const event = registration.event;
        if (!event || !event.startDate) return;

        const eventStart = new Date(event.startDate);
        const timeDiff = eventStart.getTime() - now.getTime();
        const hoursUntilEvent = timeDiff / (1000 * 60 * 60);

        // Create demo reminders for events in the next 7 days
        if (hoursUntilEvent > 0 && hoursUntilEvent <= 168) { // 7 days = 168 hours
          if (Math.random() > 0.5) { // 50% chance for demo
            simulateEventReminder24h({
              title: event.title || event.name,
              type: event.type,
              location: event.location,
              startDate: event.startDate,
              id: event._id || event.id
            });
            remindersCreated++;
          }
        }
      });

      return { 
        success: true, 
        message: `Created ${remindersCreated} demo reminder(s)`,
        count: remindersCreated 
      };
      
    } catch (error) {
      console.error('Error in manual reminder check:', error);
      return { success: false, message: 'Error checking reminders' };
    }
  };

  return { checkReminders };
};

/**
 * Enhanced simulation functions that accept event data
 */
export const createEventReminder = (eventData, reminderType = '24h') => {
  if (reminderType === '24h') {
    return simulateEventReminder24h(eventData);
  } else if (reminderType === '1h') {
    return simulateEventReminder1h(eventData);
  }
};

export default useEventReminders;