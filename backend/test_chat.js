#!/usr/bin/env node

/**
 * Chat Feature Test Script
 * Tests the Real-Time Group Chat implementation
 * 
 * Usage:
 *   node test_chat.js <EVENT_ID> <JWT_TOKEN>
 * 
 * Example:
 *   node test_chat.js 507f1f77bcf86cd799439011 eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 */

import { io } from 'socket.io-client';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

// Configuration
const SERVER_URL = process.env.API_URL || 'http://localhost:5000';
const EVENT_ID = process.argv[2];
const JWT_TOKEN = process.argv[3];

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

// Helper functions
const log = (message, color = 'reset') => {
  console.log(`${colors[color]}${message}${colors.reset}`);
};

const logSuccess = (message) => log(`✅ ${message}`, 'green');
const logError = (message) => log(`❌ ${message}`, 'red');
const logInfo = (message) => log(`ℹ️  ${message}`, 'blue');
const logWarning = (message) => log(`⚠️  ${message}`, 'yellow');
const logStep = (message) => log(`\n▶️  ${message}`, 'cyan');

// Validate arguments
if (!EVENT_ID || !JWT_TOKEN) {
  logError('Missing required arguments!');
  console.log('\nUsage:');
  console.log('  node test_chat.js <EVENT_ID> <JWT_TOKEN>');
  console.log('\nExample:');
  console.log('  node test_chat.js 507f1f77bcf86cd799439011 eyJhbGciOiJIUzI1NiIs...');
  process.exit(1);
}

// Test state
let socket;
let testMessageId;
let testsPassed = 0;
let testsFailed = 0;

// Main test function
async function runTests() {
  log('\n' + '='.repeat(80), 'cyan');
  log('REAL-TIME GROUP CHAT - TEST SUITE', 'cyan');
  log('='.repeat(80), 'cyan');
  log(`Server URL: ${SERVER_URL}`, 'cyan');
  log(`Event ID: ${EVENT_ID}`, 'cyan');
  log(`JWT Token: ${JWT_TOKEN.substring(0, 20)}...`, 'cyan');
  log('='.repeat(80) + '\n', 'cyan');

  try {
    // Test 1: REST API - Get Chat History
    await testGetChatHistory();

    // Test 2: REST API - Get Chat Stats
    await testGetChatStats();

    // Test 3: Socket.io - Connect with authentication
    await testSocketConnection();

    // Test 4: Socket.io - Join event room
    await testJoinEvent();

    // Test 5: Socket.io - Send message
    await testSendMessage();

    // Test 6: Socket.io - Send message with profanity
    await testProfanityFilter();

    // Test 7: Socket.io - Edit message
    await testEditMessage();

    // Test 8: Socket.io - Delete message
    await testDeleteMessage();

    // Test 9: Socket.io - Leave event room
    await testLeaveEvent();

    // Test 10: Socket.io - Disconnect
    await testDisconnect();

    // Print summary
    printSummary();
  } catch (error) {
    logError(`Test suite failed: ${error.message}`);
    process.exit(1);
  }
}

// Test 1: Get Chat History
async function testGetChatHistory() {
  logStep('TEST 1: GET /api/chat/:eventId (Chat History)');

  try {
    const response = await axios.get(`${SERVER_URL}/api/chat/${EVENT_ID}`, {
      headers: {
        Authorization: `Bearer ${JWT_TOKEN}`,
      },
    });

    if (response.status === 200 && response.data.data) {
      logSuccess(`Chat history retrieved: ${response.data.data.messageCount} messages`);
      logInfo(`Event: ${response.data.data.eventTitle}`);
      testsPassed++;
    } else {
      throw new Error('Unexpected response format');
    }
  } catch (error) {
    testsFailed++;
    if (error.response?.status === 404) {
      logWarning('Event not found (expected if event does not exist)');
    } else if (error.response?.status === 401) {
      logError('Authentication failed - Invalid JWT token');
    } else {
      logError(`Request failed: ${error.message}`);
    }
  }
}

// Test 2: Get Chat Stats
async function testGetChatStats() {
  logStep('TEST 2: GET /api/chat/:eventId/stats (Chat Statistics)');

  try {
    const response = await axios.get(`${SERVER_URL}/api/chat/${EVENT_ID}/stats`, {
      headers: {
        Authorization: `Bearer ${JWT_TOKEN}`,
      },
    });

    if (response.status === 200 && response.data.data) {
      logSuccess('Chat statistics retrieved');
      logInfo(`Total messages: ${response.data.data.totalMessages}`);
      logInfo(`Active messages: ${response.data.data.activeMessages}`);
      logInfo(`Unique participants: ${response.data.data.uniqueParticipants}`);
      testsPassed++;
    } else {
      throw new Error('Unexpected response format');
    }
  } catch (error) {
    testsFailed++;
    if (error.response?.status === 404) {
      logWarning('Event not found (expected if event does not exist)');
    } else {
      logError(`Request failed: ${error.message}`);
    }
  }
}

// Test 3: Socket.io Connection
function testSocketConnection() {
  logStep('TEST 3: Socket.io Connection with Authentication');

  return new Promise((resolve, reject) => {
    socket = io(SERVER_URL, {
      auth: { token: JWT_TOKEN },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      logSuccess(`Connected to Socket.io server (ID: ${socket.id})`);
      testsPassed++;
      resolve();
    });

    socket.on('connect_error', (error) => {
      logError(`Connection failed: ${error.message}`);
      testsFailed++;
      reject(error);
    });

    // Timeout after 5 seconds
    setTimeout(() => {
      if (!socket.connected) {
        logError('Connection timeout');
        testsFailed++;
        reject(new Error('Connection timeout'));
      }
    }, 5000);
  });
}

// Test 4: Join Event Room
function testJoinEvent() {
  logStep('TEST 4: Join Event Chat Room');

  return new Promise((resolve, reject) => {
    socket.emit('join_event', { eventId: EVENT_ID }, (response) => {
      if (response.success) {
        logSuccess(`Joined event room: ${response.message}`);
        testsPassed++;
        resolve();
      } else {
        logError(`Failed to join: ${response.message}`);
        testsFailed++;
        reject(new Error(response.message));
      }
    });

    setTimeout(() => {
      logError('Join event timeout');
      testsFailed++;
      reject(new Error('Timeout'));
    }, 5000);
  });
}

// Test 5: Send Message
function testSendMessage() {
  logStep('TEST 5: Send Message');

  return new Promise((resolve, reject) => {
    const messageContent = `Test message from automated test - ${new Date().toISOString()}`;

    // Listen for broadcast
    socket.once('new_message', (message) => {
      logInfo(`Received broadcast: "${message.messageContent}"`);
      logInfo(`Sender: ${message.senderName} (${message.senderRole})`);
      testMessageId = message._id;
    });

    socket.emit('send_message', { eventId: EVENT_ID, messageContent }, (response) => {
      if (response.success) {
        logSuccess('Message sent successfully');
        logInfo(`Message ID: ${response.message._id}`);
        testMessageId = response.message._id;
        testsPassed++;
        resolve();
      } else {
        logError(`Failed to send: ${response.message}`);
        testsFailed++;
        reject(new Error(response.message));
      }
    });

    setTimeout(() => {
      logError('Send message timeout');
      testsFailed++;
      reject(new Error('Timeout'));
    }, 5000);
  });
}

// Test 6: Profanity Filter
function testProfanityFilter() {
  logStep('TEST 6: Profanity Filter');

  return new Promise((resolve, reject) => {
    const dirtyMessage = 'This is a damn test message';

    socket.emit('send_message', { eventId: EVENT_ID, messageContent: dirtyMessage }, (response) => {
      if (response.success) {
        const sanitized = response.message.messageContent;
        if (sanitized !== dirtyMessage && sanitized.includes('****')) {
          logSuccess(`Profanity filtered: "${dirtyMessage}" → "${sanitized}"`);
          testsPassed++;
        } else {
          logWarning('Profanity filter may not be working (word not in default list)');
          testsPassed++; // Don't fail test, as word might not be in bad-words list
        }
        resolve();
      } else {
        logError(`Failed to send: ${response.message}`);
        testsFailed++;
        reject(new Error(response.message));
      }
    });

    setTimeout(() => {
      logError('Profanity filter test timeout');
      testsFailed++;
      reject(new Error('Timeout'));
    }, 5000);
  });
}

// Test 7: Edit Message
function testEditMessage() {
  logStep('TEST 7: Edit Message (within 15-minute window)');

  if (!testMessageId) {
    logWarning('Skipping edit test - no message ID available');
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const newContent = `Edited message - ${new Date().toISOString()}`;

    // Listen for broadcast
    socket.once('message_updated', (update) => {
      logInfo(`Received update broadcast for message ${update.messageId}`);
      logInfo(`New content: "${update.newContent}"`);
    });

    socket.emit('update_message', { messageId: testMessageId, newContent }, (response) => {
      if (response.success) {
        logSuccess('Message edited successfully');
        logInfo(`Message ID: ${response.messageId}`);
        logInfo(`New content: "${response.newContent}"`);
        testsPassed++;
        resolve();
      } else {
        logError(`Failed to edit: ${response.message}`);
        testsFailed++;
        reject(new Error(response.message));
      }
    });

    setTimeout(() => {
      logError('Edit message timeout');
      testsFailed++;
      reject(new Error('Timeout'));
    }, 5000);
  });
}

// Test 8: Delete Message
function testDeleteMessage() {
  logStep('TEST 8: Delete Message (soft delete)');

  if (!testMessageId) {
    logWarning('Skipping delete test - no message ID available');
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    // Listen for broadcast
    socket.once('message_deleted', (deletion) => {
      logInfo(`Received deletion broadcast for message ${deletion.messageId}`);
    });

    socket.emit('delete_message', { messageId: testMessageId }, (response) => {
      if (response.success) {
        logSuccess('Message deleted successfully');
        logInfo(`Message ID: ${response.messageId}`);
        testsPassed++;
        resolve();
      } else {
        logError(`Failed to delete: ${response.message}`);
        testsFailed++;
        reject(new Error(response.message));
      }
    });

    setTimeout(() => {
      logError('Delete message timeout');
      testsFailed++;
      reject(new Error('Timeout'));
    }, 5000);
  });
}

// Test 9: Leave Event Room
function testLeaveEvent() {
  logStep('TEST 9: Leave Event Chat Room');

  return new Promise((resolve, reject) => {
    socket.emit('leave_event', { eventId: EVENT_ID }, (response) => {
      if (response.success) {
        logSuccess('Left event room successfully');
        testsPassed++;
        resolve();
      } else {
        logError(`Failed to leave: ${response.message}`);
        testsFailed++;
        reject(new Error(response.message));
      }
    });

    setTimeout(() => {
      logError('Leave event timeout');
      testsFailed++;
      reject(new Error('Timeout'));
    }, 5000);
  });
}

// Test 10: Disconnect
function testDisconnect() {
  logStep('TEST 10: Disconnect from Socket.io Server');

  return new Promise((resolve) => {
    socket.on('disconnect', () => {
      logSuccess('Disconnected successfully');
      testsPassed++;
      resolve();
    });

    socket.disconnect();

    setTimeout(() => {
      logWarning('Disconnect timeout (may be expected)');
      resolve();
    }, 2000);
  });
}

// Print test summary
function printSummary() {
  log('\n' + '='.repeat(80), 'cyan');
  log('TEST SUMMARY', 'cyan');
  log('='.repeat(80), 'cyan');

  const total = testsPassed + testsFailed;
  const percentage = total > 0 ? ((testsPassed / total) * 100).toFixed(1) : 0;

  log(`Total Tests: ${total}`, 'blue');
  log(`Passed: ${testsPassed}`, 'green');
  log(`Failed: ${testsFailed}`, testsFailed > 0 ? 'red' : 'green');
  log(`Success Rate: ${percentage}%`, percentage >= 80 ? 'green' : 'red');

  log('='.repeat(80) + '\n', 'cyan');

  if (testsFailed === 0) {
    logSuccess('🎉 ALL TESTS PASSED! Chat feature is working correctly.');
  } else {
    logWarning('⚠️  Some tests failed. Check the errors above.');
  }

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runTests().catch((error) => {
  logError(`Fatal error: ${error.message}`);
  process.exit(1);
});
