// Mock notification data for testing
const mockNotifications = [
  {
    id: '0',
    type: 'workshop_submission',
    title: 'New Workshop Submission',
    message: 'Dr. Ahmed Hassan submitted a workshop "Machine Learning Fundamentals" for review',
    isRead: false,
    createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(), // 10 minutes ago
    userId: 'eventsoffice1',
    relatedEvent: {
      id: 'workshop1',
      title: 'Machine Learning Fundamentals',
      type: 'Workshop',
      startDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString() // 10 days from now
    },
    relatedUser: {
      id: 'prof1',
      firstName: 'Ahmed',
      lastName: 'Hassan'
    }
  },
  {
    id: '1',
    type: 'application_approved',
    title: 'Application Approved',
    message: 'Your bazaar application for "Spring Tech Fair 2025" has been approved. Payment is required within 3 days.',
    isRead: false,
    createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 minutes ago
    userId: 'vendor1'
  },
  {
    id: '2',
    type: 'payment_reminder',
    title: 'Payment Reminder',
    message: 'Payment for your platform booth application is due in 2 days. Please complete payment to secure your spot.',
    isRead: false,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    userId: 'vendor1'
  },
  {
    id: '3',
    type: 'payment_receipt',
    title: 'Payment Receipt Sent',
    message: 'Your payment receipt for $150 has been sent to your email. Transaction ID: TXN-2024-001.',
    isRead: true,
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
    userId: 'vendor1'
  },
  {
    id: '4',
    type: 'payment_overdue',
    title: 'Payment Overdue',
    message: 'Your payment for the approved application is overdue. Please complete payment immediately to avoid cancellation.',
    isRead: false,
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(), // 12 hours ago
    userId: 'vendor1'
  },
  {
    id: '5',
    type: 'event_reminder',
    title: 'Event Starting Soon',
    message: 'The "Winter Innovation Expo" starts tomorrow at 9:00 AM. Please arrive 30 minutes early for setup.',
    isRead: false,
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
    userId: 'vendor1'
  },
  {
    id: '6',
    type: 'new_event',
    title: 'New Workshop Available: Advanced React Patterns',
    message: 'A new workshop "Advanced React Patterns" has been created by Prof. Sarah Johnson. Registration opens tomorrow at 9:00 AM.',
    isRead: false,
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 minutes ago
    userId: 'user1',
    relatedEvent: {
      id: 'event1',
      title: 'Advanced React Patterns',
      type: 'Workshop',
      startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // Next week
    }
  },
  {
    id: '7',
    type: 'new_event',
    title: 'New Trip Available: Cairo Historical Tour',
    message: 'Join us for an exciting historical tour of Cairo\'s ancient sites. Limited spots available!',
    isRead: false,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    userId: 'user1',
    relatedEvent: {
      id: 'event2',
      title: 'Cairo Historical Tour',
      type: 'Trip',
      startDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString() // 2 weeks from now
    }
  },
  {
    id: '8',
    type: 'new_event',
    title: 'New Conference: Tech Innovation Summit 2025',
    message: 'The Tech Innovation Summit 2025 is now open for registration. Don\'t miss keynotes from industry leaders.',
    isRead: true,
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // 1 day ago

    title: 'Application Rejected',
    message: 'Unfortunately, your application for "Autumn Food Festival" has been rejected due to space limitations.',
    isRead: true,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
    userId: 'vendor1'
  },
  {
    id: '7',
    type: 'payment_reminder',
    title: 'Final Payment Notice',
    message: 'This is your final reminder to complete payment for booth B12. Payment deadline is today at 11:59 PM.',
    isRead: false,
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
    userId: 'vendor1'
  },
  {
    id: '8',
    type: 'event_reminder_24h',
    title: 'Event Tomorrow: Advanced React Workshop',
    message: 'Reminder: Your registered event "Advanced React Workshop" starts tomorrow at 2:00 PM. Don\'t forget to bring your laptop!',
    isRead: false,
    createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(), // 10 minutes ago
    userId: 'user1',
    relatedEvent: {
      id: 'event1',
      title: 'Advanced React Workshop',
      type: 'Workshop',
      startDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
      location: 'Computer Lab A'
    }
  },
  {
    id: '9',
    type: 'event_reminder_1h',
    title: 'Event Starting Soon: Cairo Museum Trip',
    message: 'Your registered trip "Cairo Museum Trip" starts in 1 hour! Please arrive at the university gate by 8:00 AM.',
    isRead: false,
    createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 minutes ago
    userId: 'user1',
    relatedEvent: {
      id: 'event2',
      title: 'Cairo Museum Trip',
      type: 'Trip',
      startDate: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 hour from now
      location: 'University Gate'
    }
  },
  {
    id: '10',
    type: 'qr_codes_ready',
    title: 'QR Codes Generated',
    message: 'QR codes for your attendees have been generated and sent via email. You can now track visitor check-ins.',
    isRead: false,
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 minutes ago
    userId: 'vendor1'
  },
  {
    id: '9',
    type: 'visitor_checkin',
    title: 'New Visitor Check-in',
    message: 'John Smith has checked in to your booth using QR code. Total visitors today: 15',
    isRead: false,
    createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(), // 45 minutes ago
    userId: 'vendor1'
  },
  {
    id: '10',
    type: 'application_approved',
    title: 'Platform Booth Approved',
    message: 'Great news! Your platform booth application has been approved for a 2-week duration in Hall A.',
    isRead: true,
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
    userId: 'vendor1'
  }
];

// Mock notification service functions
export const getMockNotifications = async (params = {}) => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300));
  
  console.log('getMockNotifications called with params:', params);
  
  let filteredNotifications = [...mockNotifications];
  console.log('Initial notifications count:', filteredNotifications.length);
  
  // Filter by type
  if (params.type && params.type !== 'all') {
    filteredNotifications = filteredNotifications.filter(n => n.type === params.type);
    console.log(`Filtered by type '${params.type}':`, filteredNotifications.length);
  }
  
  // Filter by unread only
  if (params.unreadOnly) {
    filteredNotifications = filteredNotifications.filter(n => !n.isRead);
    console.log('Filtered by unread only:', filteredNotifications.length);
  }
  
  // Store total filtered count before pagination
  const totalFiltered = filteredNotifications.length;
  
  // Apply pagination
  const limit = params.limit || 10;
  const page = params.page || 1;
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  filteredNotifications = filteredNotifications.slice(startIndex, endIndex);
  
  // Calculate unread count based on current filters
  let unreadNotifications = mockNotifications.filter(n => !n.isRead);
  if (params.type && params.type !== 'all') {
    unreadNotifications = unreadNotifications.filter(n => n.type === params.type);
  }
  const unreadCount = unreadNotifications.length;
  
  return {
    success: true,
    data: filteredNotifications,
    pagination: {
      page: page,
      limit: limit,
      total: totalFiltered,
      pages: Math.ceil(totalFiltered / limit)
    },
    unreadCount
  };
};

export const markMockNotificationAsRead = async (notificationId) => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 200));
  
  const notification = mockNotifications.find(n => n.id === notificationId);
  if (notification) {
    notification.isRead = true;
    return {
      success: true,
      data: { message: 'Notification marked as read' }
    };
  }
  
  return {
    success: false,
    error: 'Notification not found'
  };
};

export const markAllMockNotificationsAsRead = async () => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300));
  
  mockNotifications.forEach(n => {
    n.isRead = true;
  });
  
  return {
    success: true,
    data: { message: 'All notifications marked as read' }
  };
};

export const deleteMockNotification = async (notificationId) => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 200));
  
  const index = mockNotifications.findIndex(n => n.id === notificationId);
  if (index > -1) {
    mockNotifications.splice(index, 1);
    return {
      success: true,
      data: { message: 'Notification deleted' }
    };
  }
  
  return {
    success: false,
    error: 'Notification not found'
  };
};

// Function to add a new mock notification (for testing real-time updates)
export const addMockNotification = (type, title, message) => {
  const newNotification = {
    id: Date.now().toString(),
    type,
    title,
    message,
    isRead: false,
    createdAt: new Date().toISOString(),
    userId: 'vendor1'
  };
  
  mockNotifications.unshift(newNotification);
  return newNotification;
};

// Simulate different notification scenarios
export const simulateNewEventNotification = (eventData = null) => {
  const sampleEvents = [
    { title: 'Advanced JavaScript Workshop', type: 'Workshop', description: 'Learn ES6+ features and modern JavaScript patterns.' },
    { title: 'Pyramids Discovery Trip', type: 'Trip', description: 'Explore the ancient wonders of Giza.' },
    { title: 'Tech Innovation Conference', type: 'Conference', description: 'Industry leaders discuss the future of technology.' },
    { title: 'Spring Artisan Bazaar', type: 'Bazaar', description: 'Local artisans showcase their handmade crafts.' }
  ];
  
  const event = eventData || sampleEvents[Math.floor(Math.random() * sampleEvents.length)];
  
  const newNotification = {
    id: `notification_${Date.now()}`,
    type: 'new_event',
    title: `New ${event.type} Available: ${event.title}`,
    message: `A new ${event.type.toLowerCase()} "${event.title}" has been created. ${event.description || 'Check it out now!'}`,
    isRead: false,
    createdAt: new Date().toISOString(),
    userId: 'user1',
    relatedEvent: {
      id: `event_${Date.now()}`,
      title: event.title,
      type: event.type,
      startDate: new Date(Date.now() + (7 + Math.floor(Math.random() * 14)) * 24 * 60 * 60 * 1000).toISOString()
    }
  };
  
  mockNotifications.unshift(newNotification);
  return newNotification;
};

export const simulatePaymentApproval = () => {
  return addMockNotification(
    'application_approved',
    'New Application Approved!',
    'Your application for "Demo Event 2025" has been approved. Payment deadline: ' + 
    new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString()
  );
};

export const simulatePaymentReminder = () => {
  return addMockNotification(
    'payment_reminder',
    'Payment Due Soon',
    'Your payment for the approved booth application is due in 24 hours. Please complete payment to secure your booking.'
  );
};

export const simulatePaymentReceipt = () => {
  return addMockNotification(
    'payment_receipt',
    'Payment Receipt Available',
    `Payment of $${Math.floor(Math.random() * 300 + 100)} processed successfully. Receipt has been sent to your email.`
  );
};

export const simulateOverduePayment = () => {
  return addMockNotification(
    'payment_overdue',
    'Payment Overdue - Action Required',
    'Your payment is now overdue. Please complete payment within 24 hours to avoid application cancellation.'
  );
};

export const simulateQRCodesReady = () => {
  return addMockNotification(
    'qr_codes_ready',
    'QR Codes Generated',
    'QR codes for all your registered attendees have been generated and sent to your email. You can now track visitor attendance.'
  );
};

export const simulateVisitorCheckin = () => {
  const visitorNames = ['Alice Johnson', 'Bob Smith', 'Carol Davis', 'David Wilson', 'Emma Brown'];
  const randomName = visitorNames[Math.floor(Math.random() * visitorNames.length)];
  const visitorCount = Math.floor(Math.random() * 50) + 1;
  
  return addMockNotification(
    'visitor_checkin',
    'New Visitor Check-in',
    `${randomName} has checked in to your booth. Total visitors today: ${visitorCount}`
  );
};

export const simulateEventReminder24h = (eventData = null) => {
  const defaultEvents = [
    { title: 'Advanced React Workshop', type: 'Workshop', location: 'Computer Lab A' },
    { title: 'Cairo Historical Tour', type: 'Trip', location: 'University Gate' },
    { title: 'AI Conference 2025', type: 'Conference', location: 'Main Auditorium' },
    { title: 'Spring Craft Bazaar', type: 'Bazaar', location: 'Campus Plaza' }
  ];
  
  const event = eventData || defaultEvents[Math.floor(Math.random() * defaultEvents.length)];
  
  const newNotification = {
    id: `reminder_24h_${Date.now()}`,
    type: 'event_reminder_24h',
    title: `Event Tomorrow: ${event.title}`,
    message: `Reminder: Your registered event "${event.title}" starts tomorrow. ${event.location ? `Location: ${event.location}` : 'Check your email for location details.'}`,
    isRead: false,
    createdAt: new Date().toISOString(),
    userId: 'user1',
    relatedEvent: {
      id: event.id || `event_${Date.now()}`,
      title: event.title,
      type: event.type,
      startDate: event.startDate || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
      location: event.location
    }
  };
  
  mockNotifications.unshift(newNotification);
  return newNotification;
};

export const simulateEventReminder1h = (eventData = null) => {
  const defaultEvents = [
    { title: 'JavaScript Bootcamp', type: 'Workshop', location: 'Lab B', time: '2:00 PM' },
    { title: 'Pyramids Discovery', type: 'Trip', location: 'University Gate', time: '8:00 AM' },
    { title: 'Tech Summit Opening', type: 'Conference', location: 'Main Hall', time: '10:00 AM' },
    { title: 'Artisan Market', type: 'Bazaar', location: 'Courtyard', time: '9:00 AM' }
  ];
  
  const event = eventData || defaultEvents[Math.floor(Math.random() * defaultEvents.length)];
  const eventTime = event.time || new Date(Date.now() + 60 * 60 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  const newNotification = {
    id: `reminder_1h_${Date.now()}`,
    type: 'event_reminder_1h',
    title: `Starting Soon: ${event.title}`,
    message: `Your registered event "${event.title}" starts in 1 hour (${eventTime})! ${event.location ? `Please arrive at ${event.location}.` : 'Check your email for location.'}`,
    isRead: false,
    createdAt: new Date().toISOString(),
    userId: 'user1',
    relatedEvent: {
      id: event.id || `event_${Date.now()}`,
      title: event.title,
      type: event.type,
      startDate: event.startDate || new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 hour from now
      location: event.location
    }
  };
  
  mockNotifications.unshift(newNotification);
  return newNotification;
};

export default {
  getMockNotifications,
  markMockNotificationAsRead,
  markAllMockNotificationsAsRead,
  deleteMockNotification,
  addMockNotification,
  simulateNewEventNotification,
  simulatePaymentApproval,
  simulatePaymentReminder,
  simulatePaymentReceipt,
  simulateOverduePayment,
  simulateQRCodesReady,
  simulateVisitorCheckin,
  simulateEventReminder24h,
  simulateEventReminder1h
};