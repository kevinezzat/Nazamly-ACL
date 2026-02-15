import { useEffect } from 'react';
import { simulateNewEventNotification } from '../services/mockNotificationService';

/**
 * Custom hook to listen for new events and create notifications
 * In a real application, this would listen to WebSocket events or poll the API
 * For now, it demonstrates how to automatically create notifications when events are added
 */
export const useEventNotifications = (isEnabled = true) => {
  
  // Function to create notification for a new event
  const notifyNewEvent = (eventData) => {
    if (!isEnabled) return;
    
    // For now, using the mock service
    // In a real app, this would make an API call to create the notification
    simulateNewEventNotification(eventData);
  };

  // Function to simulate listening for events (for demonstration)
  const simulateEventListener = () => {
    // This simulates receiving real-time event creation notifications
    // In a real app, you would set up WebSocket listeners or polling here
    
    // Example: Listen for custom events from event creation components
    const handleNewEventCreated = (event) => {
      if (event.detail && event.detail.eventData) {
        notifyNewEvent(event.detail.eventData);
      }
    };

    // Listen for custom event
    window.addEventListener('eventCreated', handleNewEventCreated);

    // Cleanup
    return () => {
      window.removeEventListener('eventCreated', handleNewEventCreated);
    };
  };

  useEffect(() => {
    if (!isEnabled) return;

    // Set up event listeners
    const cleanup = simulateEventListener();

    // Return cleanup function
    return cleanup;
  }, [isEnabled]);

  return {
    notifyNewEvent
  };
};

/**
 * Function to dispatch event creation notification
 * Call this from event creation components
 */
export const dispatchEventCreatedNotification = (eventData) => {
  const event = new CustomEvent('eventCreated', {
    detail: { eventData }
  });
  window.dispatchEvent(event);
};

export default useEventNotifications;