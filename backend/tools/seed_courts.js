/**
 * Seed script to populate courts data
 * Run this script to add sample courts to your database
 * 
 * Usage: node backend/tools/seed_courts.js
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '../.env') });

// Import Court model
import Court from '../src/models/Court.js';

/**
 * Helper function to generate time slots for multiple days
 * @param {string} startDate - Starting date in YYYY-MM-DD format
 * @param {number} numberOfDays - Number of days to generate slots for
 * @param {Array} timeSlots - Array of time strings (e.g., ["09:00", "10:00"])
 * @returns {Array} Array of time slot objects
 */
function generateTimeSlots(startDate, numberOfDays, timeSlots) {
  const slots = [];
  const start = new Date(startDate);

  for (let day = 0; day < numberOfDays; day++) {
    const currentDate = new Date(start);
    currentDate.setDate(start.getDate() + day);

    timeSlots.forEach((time) => {
      const [hours, minutes] = time.split(':');
      const nextHour = (parseInt(hours) + 1).toString().padStart(2, '0');
      const endTime = `${nextHour}:${minutes}`;

      // Randomly make some slots booked (20% chance)
      const isBooked = Math.random() < 0.2;

      slots.push({
        date: currentDate,
        startTime: time,
        endTime: endTime,
        isAvailable: !isBooked,
        bookedBy: isBooked ? null : null, // Would be userId in real scenario
        bookedAt: isBooked ? new Date(currentDate.getTime() - Math.random() * 5 * 24 * 60 * 60 * 1000) : null
      });
    });
  }

  return slots;
}

// Sample Courts Data
const courtsData = [
  // Basketball Courts
  {
    name: "Main Basketball Court",
    type: "Basketball",
    location: "Sports Complex - Ground Floor",
    description: "Full-size indoor basketball court with professional flooring and modern amenities",
    capacity: 20,
    amenities: ["Night lighting", "Electronic scoreboard", "Seating area", "Air conditioning"],
    status: "Active",
    timeSlots: generateTimeSlots("2025-10-18", 30, ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"])
  },
  {
    name: "Outdoor Basketball Court",
    type: "Basketball",
    location: "Outdoor Sports Area - East Side",
    description: "Outdoor basketball court with weather-resistant surface, perfect for casual games",
    capacity: 15,
    amenities: ["Night lighting", "Seating area", "Water fountain"],
    status: "Active",
    timeSlots: generateTimeSlots("2025-10-18", 30, ["08:00", "09:00", "10:00", "11:00", "15:00", "16:00", "17:00", "18:00"])
  },

  // Tennis Courts
  {
    name: "Tennis Court 1",
    type: "Tennis",
    location: "Outdoor Sports Area - West Side",
    description: "Professional tennis court with clay surface, ideal for competitive play",
    capacity: 4,
    amenities: ["Night lighting", "Professional net", "Seating", "Ball machine"],
    status: "Active",
    timeSlots: generateTimeSlots("2025-10-18", 30, ["07:00", "08:00", "09:00", "10:00", "14:00", "15:00", "16:00", "17:00", "18:00"])
  },
  {
    name: "Tennis Court 2",
    type: "Tennis",
    location: "Outdoor Sports Area - West Side",
    description: "Hard court surface tennis court suitable for all weather conditions",
    capacity: 4,
    amenities: ["Night lighting", "Net", "Seating", "Water fountain"],
    status: "Active",
    timeSlots: generateTimeSlots("2025-10-18", 30, ["07:00", "08:00", "09:00", "10:00", "14:00", "15:00", "16:00", "17:00", "18:00"])
  },
  {
    name: "Indoor Tennis Court",
    type: "Tennis",
    location: "Sports Complex - First Floor",
    description: "Indoor tennis court with climate control and professional lighting",
    capacity: 4,
    amenities: ["Air conditioning", "Professional lighting", "Net", "Seating area", "Locker rooms"],
    status: "Active",
    timeSlots: generateTimeSlots("2025-10-18", 30, ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"])
  },

  // Football Fields
  {
    name: "Main Football Field",
    type: "Football",
    location: "Main Stadium",
    description: "Full-size football field with natural grass, perfect for matches",
    capacity: 22,
    amenities: ["Night lighting", "Goals", "Seating stands", "Changing rooms", "Score tower"],
    status: "Active",
    timeSlots: generateTimeSlots("2025-10-18", 30, ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00"])
  },
  {
    name: "Training Football Field",
    type: "Football",
    location: "Training Ground - North",
    description: "Medium-size training field with artificial turf, ideal for practice sessions",
    capacity: 14,
    amenities: ["Night lighting", "Goals", "Seating area", "Equipment storage"],
    status: "Active",
    timeSlots: generateTimeSlots("2025-10-18", 30, ["07:00", "09:00", "11:00", "13:00", "15:00", "17:00", "19:00"])
  },
  {
    name: "5-a-side Football Court",
    type: "Football",
    location: "Indoor Sports Complex",
    description: "Indoor 5-a-side football court with artificial turf and climate control",
    capacity: 10,
    amenities: ["Air conditioning", "Goals", "Seating area", "Electronic scoreboard", "Changing rooms"],
    status: "Active",
    timeSlots: generateTimeSlots("2025-10-18", 30, ["09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"])
  }
];

// Main seed function
async function seedCourts() {
  try {
    console.log('🏀 Starting courts database seed...\n');

    // Connect to MongoDB
    console.log('📡 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI || process.env.MONGO_URL);
    console.log('✅ Connected to MongoDB\n');

    // Clear existing courts
    console.log('🗑️  Clearing existing courts...');
    await Court.deleteMany({});
    console.log('✅ Cleared existing courts\n');

    // Insert courts
    console.log('🏟️  Inserting courts data...');
    const insertedCourts = await Court.insertMany(courtsData);
    console.log(`✅ Inserted ${insertedCourts.length} courts\n`);

    // Summary
    console.log('📊 Seed Summary:');
    console.log('================');
    
    const summary = insertedCourts.reduce((acc, court) => {
      acc[court.type] = (acc[court.type] || 0) + 1;
      return acc;
    }, {});
    
    Object.entries(summary).forEach(([type, count]) => {
      console.log(`${type}: ${count} court(s)`);
    });

    // Calculate total time slots
    const totalSlots = insertedCourts.reduce((sum, court) => sum + court.timeSlots.length, 0);
    console.log(`\n📅 Time slots generated for next 30 days starting from 2025-10-18`);
    console.log(`   Total time slots created: ${totalSlots}`);
    console.log(`   Available slots: ~${Math.floor(totalSlots * 0.8)} (80% availability)`);
    console.log(`   Booked slots: ~${Math.floor(totalSlots * 0.2)} (20% booked)\n`);

    console.log('💡 You can now test the following endpoints:');
    console.log('   - GET http://localhost:5000/api/courts');
    console.log('   - GET http://localhost:5000/api/courts?type=Basketball');
    console.log('   - GET http://localhost:5000/api/courts?date=2025-10-20');
    console.log('   - GET http://localhost:5000/api/courts/:courtId');
    console.log('   - GET http://localhost:5000/api/courts/:courtId/available-slots?startDate=2025-10-20&endDate=2025-10-25\n');

    console.log('🎉 Court seeding completed successfully!');

  } catch (error) {
    console.error('❌ Error seeding courts:', error);
  } finally {
    // Close connection
    await mongoose.connection.close();
    console.log('\n👋 Database connection closed');
    process.exit(0);
  }
}

// Run the seed function
seedCourts();
