/**
 * Seed Script: Create Professor User
 * 
 * This script creates a professor user in the database.
 * Run this script to set up a test professor account for workshop management.
 * 
 * Usage:
 *   node tools/create_professor_user.js
 */

import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import User from '../src/models/User.js';
import { ROLES } from '../src/constants/roles.js';
import { USER_STATUS } from '../src/constants/statuses.js';

// Load environment variables
dotenv.config();

const PROFESSOR_DATA = {
    email: 'professor@guc.edu.eg',
    password: 'SecurePassword123',
    role: ROLES.PROFESSOR,
    status: 'Active',
    firstName: 'Ahmed',
    lastName: 'Hassan',
    universityId: 'PROF-001'
};

async function createProfessorUser() {
    try {
        // Connect to MongoDB
        console.log('🔌 Connecting to database...');
        await mongoose.connect(process.env.MONGO_URL);
        console.log('✅ Connected to database');

        // Check if professor user already exists
        const existingProfessor = await User.findOne({ email: PROFESSOR_DATA.email });
        if (existingProfessor) {
            console.log('⚠️  Professor user already exists with email:', PROFESSOR_DATA.email);
            console.log('👤 User ID:', existingProfessor._id);
            console.log('📧 Email:', existingProfessor.email);
            console.log('🎭 Role:', existingProfessor.role);
            console.log('📊 Status:', existingProfessor.status);
            console.log('👨‍🏫 Name:', existingProfessor.firstName, existingProfessor.lastName);
            
            // Update role if needed
            if (existingProfessor.role !== ROLES.PROFESSOR) {
                console.log('\n🔄 Updating user role to Professor...');
                existingProfessor.role = ROLES.PROFESSOR;
                existingProfessor.status = USER_STATUS.ACTIVE;
                existingProfessor.firstName = PROFESSOR_DATA.firstName;
                existingProfessor.lastName = PROFESSOR_DATA.lastName;
                existingProfessor.universityId = PROFESSOR_DATA.universityId;
                await existingProfessor.save();
                console.log('✅ Updated existing user to Professor role');
            }
            
            await mongoose.connection.close();
            return;
        }

        // Hash the password
        console.log('🔐 Hashing password...');
        const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 10;
        const hashedPassword = await bcrypt.hash(PROFESSOR_DATA.password, saltRounds);

        // Create professor user
        console.log('👨‍🏫 Creating professor user...');
        const professorUser = new User({
            email: PROFESSOR_DATA.email.toLowerCase(),
            password: hashedPassword,
            role: PROFESSOR_DATA.role,
            status: PROFESSOR_DATA.status,
            firstName: PROFESSOR_DATA.firstName,
            lastName: PROFESSOR_DATA.lastName,
            universityId: PROFESSOR_DATA.universityId
        });

        await professorUser.save();

        console.log('\n✅ Professor user created successfully!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('📧 Email:', PROFESSOR_DATA.email);
        console.log('🔑 Password:', PROFESSOR_DATA.password);
        console.log('🎭 Role:', PROFESSOR_DATA.role);
        console.log('📊 Status:', PROFESSOR_DATA.status);
        console.log('👨‍🏫 Name:', PROFESSOR_DATA.firstName, PROFESSOR_DATA.lastName);
        console.log('🆔 University ID:', PROFESSOR_DATA.universityId);
        console.log('🆔 User ID:', professorUser._id);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('\n⚡ You can now login with these credentials');
        console.log('📝 Use POST /api/auth/login to authenticate');
        console.log('🎓 This professor can create and manage workshops\n');

        // Close database connection
        await mongoose.connection.close();
        console.log('🔌 Database connection closed');
        process.exit(0);

    } catch (error) {
        console.error('❌ Error creating professor user:', error);
        await mongoose.connection.close();
        process.exit(1);
    }
}

// Run the script
createProfessorUser();
