import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import User from '../src/models/User.js';
import { ROLES } from '../src/constants/roles.js';
import { USER_STATUS } from '../src/constants/statuses.js';

// Load .env from backend directory
dotenv.config({ path: new URL('../.env', import.meta.url).pathname });

const MONGO_URL = process.env.MONGO_URL || 'mongodb://localhost:27017/nazamly';

async function createTestEventOffice() {
  try {
    await mongoose.connect(MONGO_URL, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    const email = process.env.TEST_EVENT_OFFICE_EMAIL || 'event.office@example.com';
    const plainPassword = process.env.TEST_EVENT_OFFICE_PASSWORD || 'Password123!';
    const firstName = process.env.TEST_EVENT_OFFICE_FIRSTNAME || 'Event';
    const lastName = process.env.TEST_EVENT_OFFICE_LASTNAME || 'Office';

    // Check existing
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      console.log(`User with email ${email} already exists. Updating role to EventOffice.`);
      existing.role = ROLES.EVENT_OFFICE;
      existing.status = USER_STATUS.ACTIVE;
      existing.firstName = firstName;
      existing.lastName = lastName;
      await existing.save();
      console.log('Updated existing user to EventOffice role.');
      process.exit(0);
    }

    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 10;
    const hashed = await bcrypt.hash(plainPassword, saltRounds);

    const user = new User({
      email: email.toLowerCase(),
      password: hashed,
      role: ROLES.EVENT_OFFICE,
      status: USER_STATUS.ACTIVE,
      firstName,
      lastName,
    });

    await user.save();
    console.log(`Created EventOffice user: ${email} with password: ${plainPassword}`);
    console.log('You can now login via POST /api/auth/login');

    process.exit(0);
  } catch (err) {
    console.error('Error creating test user:', err);
    process.exit(1);
  }
}

createTestEventOffice();
