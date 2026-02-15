import React, { useState } from 'react';
import { dispatchEventCreatedNotification } from '../../hooks/useEventNotifications';
import { createEventReminder } from '../../hooks/useEventReminders';

/**
 * Demo component for testing event notifications
 * This shows how notifications are automatically created when events are added
 */
const EventNotificationDemo = ({ className = '' }) => {
  const [isCreating, setIsCreating] = useState(false);

  const demoEvents = [
    {
      title: 'Advanced React Workshop',
      type: 'Workshop',
      description: 'Learn advanced React patterns and best practices.',
      startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      title: 'Cairo Museum Trip',
      type: 'Trip',
      description: 'Explore ancient Egyptian artifacts and history.',
      startDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      title: 'Tech Innovation Conference',
      type: 'Conference',
      description: 'Industry leaders discuss the future of technology.',
      startDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      title: 'Handmade Crafts Bazaar',
      type: 'Bazaar',
      description: 'Local artisans showcase their handmade products.',
      startDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];

  const createDemoEvent = async (eventData) => {
    setIsCreating(true);
    
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Dispatch the event creation notification
      dispatchEventCreatedNotification({
        ...eventData,
        id: `demo-${Date.now()}`
      });
      
      console.log('Demo event created:', eventData.title);
    } catch (error) {
      console.error('Failed to create demo event:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const createDemoReminder = async (event, reminderType) => {
    setIsCreating(true);
    
    try {
      // Simulate delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Create the reminder notification
      createEventReminder(event, reminderType);
      
      console.log(`Demo ${reminderType} reminder created for:`, event.title);
    } catch (error) {
      console.error('Failed to create reminder:', error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className={`bg-white/5 border border-white/10 rounded-lg p-4 ${className}`}>
      <h3 className="text-lg font-semibold text-white mb-3">
        🎯 Event Notification & Reminder Demo
      </h3>
      <p className="text-gray-300 text-sm mb-4">
        Test the notification system by creating new events or simulating event reminders!
      </p>
      
      {/* Event Creation Section */}
      <div className="mb-6">
        <h4 className="text-md font-medium text-white mb-2">📅 Create New Events</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {demoEvents.map((event, index) => (
            <button
              key={index}
              onClick={() => createDemoEvent(event)}
              disabled={isCreating}
              className={`
                p-3 text-left rounded border transition-colors
                ${isCreating 
                  ? 'bg-gray-700 border-gray-600 text-gray-500 cursor-not-allowed'
                  : 'bg-white/5 border-white/20 text-white hover:bg-white/10 hover:border-white/30'
                }
              `}
            >
              <div className="font-medium text-sm">{event.title}</div>
              <div className="text-xs text-gray-400 mt-1">
                {event.type} • {new Date(event.startDate).toLocaleDateString()}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Event Reminder Section */}
      <div className="border-t border-white/10 pt-4">
        <h4 className="text-md font-medium text-white mb-2">⏰ Event Reminders</h4>
        <p className="text-xs text-gray-400 mb-3">
          Simulate reminders for registered events (24h and 1h before start time)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => createDemoReminder(demoEvents[0], '24h')}
            disabled={isCreating}
            className={`
              p-2 text-center rounded border transition-colors
              ${isCreating 
                ? 'bg-gray-700 border-gray-600 text-gray-500 cursor-not-allowed'
                : 'bg-orange-900/20 border-orange-500/30 text-orange-300 hover:bg-orange-900/30'
              }
            `}
          >
            <div className="text-sm">⏰ 24h Reminder</div>
            <div className="text-xs opacity-70">Tomorrow reminder</div>
          </button>
          <button
            onClick={() => createDemoReminder(demoEvents[1], '1h')}
            disabled={isCreating}
            className={`
              p-2 text-center rounded border transition-colors
              ${isCreating 
                ? 'bg-gray-700 border-gray-600 text-gray-500 cursor-not-allowed'
                : 'bg-red-900/20 border-red-500/30 text-red-300 hover:bg-red-900/30'
              }
            `}
          >
            <div className="text-sm">🔔 1h Reminder</div>
            <div className="text-xs opacity-70">Starting soon</div>
          </button>
        </div>
      </div>
      
      {isCreating && (
        <div className="mt-3 text-center">
          <div className="inline-flex items-center text-sm text-gray-300">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            Processing...
          </div>
        </div>
      )}
    </div>
  );
};

export default EventNotificationDemo;