import { OAuth2Client } from 'google-auth-library';
import mongoose from 'mongoose';
import User from '../models/User.model.js';
import dns from 'dns';
import { signAuthToken } from '../services/auth/token.service.js';

// Optional: keep this only if your environment needs custom DNS
dns.setServers(['8.8.8.8', '8.8.4.4']);

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// ==========================================
// Internal helper functions
// ==========================================
const successResponse = (res, data, msg = 'success', code = 200) => {
    return res.status(code).json({
        code,
        msg,
        data
    });
};

const errorResponse = (res, msg, code = 400) => {
    return res.status(code).json({
        code,
        msg,
        data: null
    });
};

const isDatabaseConnected = () => mongoose.connection.readyState === 1;

const serializeUser = (user) => ({
    id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
    avatar: user.avatar
});

// Clean and normalize username candidate
const normalizeUsername = (value) => {
    if (!value || typeof value !== 'string') return '';

    return value
        .trim()
        .replace(/\s+/g, '_')              // spaces -> underscore
        .replace(/[^a-zA-Z0-9._-]/g, '')   // keep only safe chars
        .slice(0, 30);                     // match schema maxlength
};

// Ensure username length is at least 3
const ensureMinimumUsernameLength = (value, fallback) => {
    if (value.length >= 3) return value;
    return fallback.slice(0, 30);
};

// Ensure username is unique
const ensureUniqueUsername = async (baseUsername) => {
    let candidate = baseUsername;
    let counter = 1;

    while (await User.findOne({ username: candidate })) {
        const suffix = `_${counter}`;
        const maxBaseLength = 30 - suffix.length;
        candidate = `${baseUsername.slice(0, maxBaseLength)}${suffix}`;
        counter += 1;
    }

    return candidate;
};

const buildUsernameFromGoogleProfile = async ({ name, email, googleId }) => {
    const emailPrefix = email.includes('@') ? email.split('@')[0] : '';
    const fallback = `google_user_${googleId.slice(-6)}`;

    let baseUsername = normalizeUsername(name);
    if (!baseUsername) {
        baseUsername = normalizeUsername(emailPrefix);
    }
    baseUsername = ensureMinimumUsernameLength(baseUsername, fallback);

    return await ensureUniqueUsername(baseUsername);
};

/**
 * Google login + auto registration
 * Route: POST /api/auth/google
 * Body: { idToken }
 */
export const googleLogin = async (req, res) => {
    const { idToken } = req.body;

    if (!idToken) {
        return errorResponse(res, 'Google ID Token is required', 400);
    }

    if (!isDatabaseConnected()) {
        return errorResponse(res, 'Database is unavailable. Please try again later.', 503);
    }

    let payload;

    // 1. Verify Google token
    try {
        const ticket = await client.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        payload = ticket.getPayload();
    } catch (err) {
        console.error('Google Token Verification Error:', err.message);
        return errorResponse(res, 'Invalid Google token', 401);
    }

    try {
        const {
            email,
            email_verified,
            name,
            picture,
            sub: googleId
        } = payload;

        // Basic payload validation
        if (!email || !googleId) {
            return errorResponse(res, 'Invalid Google token', 401);
        }

        // Optional but recommended: only accept verified Google emails
        if (email_verified === false) {
            return errorResponse(res, 'Google email is not verified', 401);
        }

        const normalizedEmail = email.toLowerCase();

        // 2. Find existing user
        let user = await User.findOne({ email: normalizedEmail });

        // 3. Auto-create if not found
        if (!user) {
            const username = await buildUsernameFromGoogleProfile({
                name,
                email: normalizedEmail,
                googleId
            });

            try {
                user = await User.create({
                    email: normalizedEmail,
                    username,
                    avatar: picture,
                    role: 'user'
                });
            } catch (createError) {
                // Handle possible race condition on unique email
                if (createError.code === 11000) {
                    user = await User.findOne({ email: normalizedEmail });
                } else {
                    throw createError;
                }
            }

            if (!user) {
                throw new Error('Failed to create or retrieve Google user');
            }

            console.log(`[Auth] New Google user registered: ${normalizedEmail}`);
        }

        // 4. Return unified response
        return successResponse(
            res,
            {
                user: serializeUser(user),
                token: signAuthToken(user._id)
            },
            'Google login successful',
            200
        );
    } catch (err) {
        console.error('Google Auth Internal Error:', err.message);
        return errorResponse(res, 'Internal server error', 500);
    }
};
