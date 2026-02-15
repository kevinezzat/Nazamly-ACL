/**
 * Seed Script: Create Admin User
 * 
 * This script creates an admin user in the database.
 * Run this script once to set up your initial admin account.
 * 
 * Usage:
 *   node tools/create_admin_user.js
 */

import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import User from '../src/models/User.js';
import { ROLES } from '../src/constants/roles.js';

// Load environment variables
dotenv.config();

const ADMIN_DATA = {
    email: 'admin@guc.edu.eg',
    password: 'securePassword123',
    role: ROLES.ADMIN,
    status: 'Active',
    adminName: 'System Administrator'
};

async function createAdminUser() {
    try {
        // Connect to MongoDB
        console.log('🔌 Connecting to database...');
        await mongoose.connect(process.env.MONGO_URL);
        console.log('✅ Connected to database');

        // Check if admin user already exists
        const existingAdmin = await User.findOne({ email: ADMIN_DATA.email });
        if (existingAdmin) {
            console.log('⚠️  Admin user already exists with email:', ADMIN_DATA.email);
            console.log('👤 User ID:', existingAdmin._id);
            console.log('📧 Email:', existingAdmin.email);
            console.log('🎭 Role:', existingAdmin.role);
            console.log('📊 Status:', existingAdmin.status);
            await mongoose.connection.close();
            return;
        }

        // Hash the password
        console.log('🔐 Hashing password...');
        const hashedPassword = await bcrypt.hash(ADMIN_DATA.password, 10);

        // Create admin user
        console.log('👤 Creating admin user...');
        const adminUser = new User({
            email: ADMIN_DATA.email,
            password: hashedPassword,
            role: ADMIN_DATA.role,
            status: ADMIN_DATA.status,
            adminName: ADMIN_DATA.adminName
        });

        await adminUser.save();

        console.log('\n✅ Admin user created successfully!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('📧 Email:', ADMIN_DATA.email);
        console.log('🔑 Password:', ADMIN_DATA.password);
        console.log('🎭 Role:', ADMIN_DATA.role);
        console.log('📊 Status:', ADMIN_DATA.status);
        console.log('👤 Admin Name:', ADMIN_DATA.adminName);
        console.log('🆔 User ID:', adminUser._id);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('\n⚡ You can now login with these credentials\n');

        // Close database connection
        await mongoose.connection.close();
        console.log('🔌 Database connection closed');
        process.exit(0);

    } catch (error) {
        console.error('❌ Error creating admin user:', error);
        await mongoose.connection.close();
        process.exit(1);
    }
}

// Run the script
createAdminUser();
