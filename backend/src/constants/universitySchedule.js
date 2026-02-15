/**
 * University Schedule Constants
 * Defines the official university lecture schedule for court reservations
 * 
 * All time slots are 90 minutes long, following the university's lecture schedule.
 * The gaps between slots are operational buffers and are NOT bookable.
 */

/**
 * Official university time slots
 * Each slot is exactly 90 minutes long
 * Gaps between slots are for transitions and maintenance
 */
export const UNIVERSITY_SLOTS = [
  {
    startTime: '08:15',
    endTime: '09:45',
    duration: 90 // minutes
  },
  {
    startTime: '10:00',
    endTime: '11:30',
    duration: 90 // minutes
  },
  {
    startTime: '11:45',
    endTime: '13:15',
    duration: 90 // minutes
  },
  {
    startTime: '13:45',
    endTime: '15:15',
    duration: 90 // minutes
  },
  {
    startTime: '15:45',
    endTime: '17:15',
    duration: 90 // minutes
  }
];

/**
 * Slot duration in minutes
 * All bookable slots are exactly this duration
 */
export const SLOT_DURATION_MINUTES = 90;

/**
 * Get all valid start times as an array
 * Useful for validation
 */
export const VALID_START_TIMES = UNIVERSITY_SLOTS.map(slot => slot.startTime);

/**
 * Get end time for a given start time
 * @param {string} startTime - Start time in HH:MM format
 * @returns {string|null} End time in HH:MM format, or null if invalid start time
 */
export const getEndTimeForStart = (startTime) => {
  const slot = UNIVERSITY_SLOTS.find(s => s.startTime === startTime);
  return slot ? slot.endTime : null;
};

/**
 * Validate if a given start time is valid
 * @param {string} startTime - Start time in HH:MM format
 * @returns {boolean} True if valid, false otherwise
 */
export const isValidStartTime = (startTime) => {
  return VALID_START_TIMES.includes(startTime);
};

/**
 * Time format regex for validation (HH:MM)
 */
export const TIME_FORMAT_REGEX = /^([0-1][0-9]|2[0-3]):([0-5][0-9])$/;
