import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import User from '../models/User.model.js';

dotenv.config();

const run = async () => {
  try {
    const connected = await connectDB();

    if (!connected) {
      throw new Error('Database connection failed.');
    }

    const email = 'kehan@example.com';
    const password = '123456';
    const username = 'KehanLi.admin';

    let user = await User.findOne({ email }).select('+password');

    if (user) {
      user.username = username;
      user.password = password;
      await user.save();

      console.log('Existing test user updated successfully:');
      console.log({ email, password, username });
      process.exit(0);
    }

    user = await User.create({
      username,
      email,
      password,
      role: 'user',
      avatar: '',
    });

    console.log('Test user created successfully:');
    console.log({
      id: user._id.toString(),
      email,
      password,
      username,
    });

    process.exit(0);
  } catch (error) {
    console.error('Failed to create/update test user:', error.message);
    process.exit(1);
  }
};

run();