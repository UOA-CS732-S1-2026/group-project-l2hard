import User from '../models/User.model.js';

const DEFAULT_ADMIN_USERNAME = 'alan';
const DEFAULT_ADMIN_EMAIL = 'alan@forkcast.local';

export const ensureAdminUser = async () => {
  const username = process.env.DEFAULT_ADMIN_USERNAME || DEFAULT_ADMIN_USERNAME;
  const email = (process.env.DEFAULT_ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).toLowerCase();
  const password = process.env.DEFAULT_ADMIN_PASSWORD;

  if (!password) {
    console.log('[Admin] DEFAULT_ADMIN_PASSWORD is not set. Skipping default admin bootstrap.');
    return null;
  }

  const existingUser = await User.findOne({ $or: [{ username }, { email }] }).select('+password');

  if (existingUser) {
    let changed = false;
    if (existingUser.role !== 'admin') {
      existingUser.role = 'admin';
      changed = true;
    }
    if (!existingUser.password || process.env.RESET_DEFAULT_ADMIN_PASSWORD === 'true') {
      existingUser.password = password;
      changed = true;
    }
    if (changed) await existingUser.save();
    console.log(`[Admin] Admin account ready: ${username} <${email}>`);
    return existingUser;
  }

  const admin = await User.create({
    username,
    email,
    password,
    role: 'admin',
    avatar: '',
  });

  console.log(`[Admin] Created admin account: ${username} <${email}>`);
  return admin;
};

export default ensureAdminUser;
