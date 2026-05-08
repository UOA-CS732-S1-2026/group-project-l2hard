import { Resend } from "resend";
import mongoose from "mongoose";
import User from "../models/User.model.js";
import { getAdminRegistrationCode } from "../config/auth.config.js";
import { signAuthToken } from "../services/auth/token.service.js";

// 邮箱格式校验规则
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

// 注册验证码有效期：5 分钟
const CODE_EXPIRES_MS = 5 * 60 * 1000;

// 使用进程内存临时保存验证码
const verificationStore = new Map();

const buildVerificationKey = (purpose, email) => `${purpose}:${normalizeEmail(email)}`;

// 统一成功响应格式
const successResponse = (res, data, msg = "success", code = 200) => {
  res.status(code).json({
    code,
    msg,
    data,
  });
};

// 统一错误响应格式
const errorResponse = (res, msg, code = 400) => {
  res.status(code).json({
    code,
    msg,
    data: null,
  });
};

const isDatabaseConnected = () => mongoose.connection.readyState === 1;

const databaseUnavailableResponse = (res) =>
  errorResponse(res, "Database is unavailable. Please try again later.", 503);


// 统一邮箱格式
const normalizeEmail = (email = "") => email.trim().toLowerCase();


const resolveRegistrationRole = ({ requestedRole, adminSetupCode }) => {
  if (requestedRole !== "admin") return "user";

  const expectedCode = getAdminRegistrationCode();
  if (String(adminSetupCode || "").trim() !== expectedCode) {
    const error = new Error("Admin setup code is invalid");
    error.statusCode = 403;
    throw error;
  }

  return "admin";
};


// 生成 6 位数字验证码
const createVerificationCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// 开发模式：跳过真实邮件发送
const isEmailBypassed = () => process.env.DEV_BYPASS_EMAIL === "true";

// 创建 Resend 客户端
const getResendClient = () => {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is not configured");
  }

  return new Resend(process.env.RESEND_API_KEY);
};

// 获取邮件发件人配置
const getEmailFrom = () => {
  return process.env.RESEND_FROM_EMAIL || process.env.EMAIL_FROM;
};

// 统一返回给前端的用户信息
const serializeUser = (user) => ({
  id: user._id,
  username: user.username,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
});

// 发送邮箱验证码邮件
const sendVerificationEmail = async (email, code, purpose = 'verify') => {
  // 开发模式下直接跳过真实邮件发送
  if (isEmailBypassed()) {
    console.log(`[DEV_BYPASS_EMAIL] Skip sending email to ${email}`);
    return;
  }

  const from = getEmailFrom();
  if (!from) throw new Error("RESEND_FROM_EMAIL is not configured");

  const resend = getResendClient();

  const { data, error } = await resend.emails.send({
    from,
    to: email,
    subject: purpose === 'reset' ? 'Your Forkcast password reset code' : 'Your verification code',
    text: purpose === 'reset'
      ? `Your Forkcast password reset code is ${code}. It expires in 5 minutes.`
      : `Your verification code is ${code}. It expires in 5 minutes.`,
  });

  if (error) {
    console.error("Resend API error details:", error);
    throw new Error(`Email sending failed: ${error.message}`);
  }

  console.log("Email sent successfully, ID:", data.id);
};

/**
 * 密码登录接口
 * POST /api/auth/login
 */
export const login = async (req, res) => {
  try {
    if (!isDatabaseConnected()) {
      return databaseUnavailableResponse(res);
    }

    const email = normalizeEmail(req.body.email);
    const { password } = req.body;

    if (!email || !password) {
      return errorResponse(res, "Email and password are required");
    }

    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      return errorResponse(res, "Invalid email or password", 401);
    }

    return successResponse(
      res,
      {
        user: serializeUser(user),
        token: signAuthToken(user._id),
      },
      "Login successful"
    );
  } catch (error) {
    return errorResponse(res, error.message, error.statusCode || 500);
  }
};

/**
 * 获取当前登录用户信息
 * GET /users/me
 */
export const getCurrentUser = async (req, res) => {
  try {
    if (!req.user) {
      return errorResponse(res, "User not found", 401);
    }

    return successResponse(res, serializeUser(req.user));
  } catch (error) {
    return errorResponse(res, error.message, error.statusCode || 500);
  }
};

/**
 * 发送注册验证码接口
 * POST /api/auth/send-code
 */
export const sendVerificationCode = async (req, res) => {
  try {
    if (!isDatabaseConnected()) {
      return databaseUnavailableResponse(res);
    }

    const email = normalizeEmail(req.body.email);

    if (!email || !EMAIL_REGEX.test(email)) {
      return errorResponse(res, "Valid email is required");
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return errorResponse(res, "Email is already registered", 409);
    }

    const code = createVerificationCode();

    verificationStore.set(buildVerificationKey('register', email), {
      code,
      expiresAt: Date.now() + CODE_EXPIRES_MS,
    });

    try {
      await sendVerificationEmail(email, code);
    } catch (error) {
      verificationStore.delete(buildVerificationKey('register', email));
      throw error;
    }

    // 开发期最重要：无论是否真实发送邮件，都把验证码打印出来
    console.log(
      `[${new Date().toISOString()}] Verification code generated - Email: ${email}, Code: ${code}`
    );

    return successResponse(
      res,
      {
        email,
        expiresIn: CODE_EXPIRES_MS / 1000,
        emailBypassed: isEmailBypassed(),
      },
      isEmailBypassed()
        ? "Verification code generated in development mode"
        : "Verification code sent"
    );
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

/**
 * 校验验证码并完成注册
 * POST /api/auth/verify-code
 */
export const verifyCodeAndRegister = async (req, res) => {
  try {
    if (!isDatabaseConnected()) {
      return databaseUnavailableResponse(res);
    }

    const email = normalizeEmail(req.body.email);
    const { code, username, password, avatar, role, adminSetupCode } = req.body;

    if (!email || !EMAIL_REGEX.test(email)) {
      return errorResponse(res, "Valid email is required");
    }

    if (!code || !username || !password) {
      return errorResponse(
        res,
        "Email, code, username and password are required"
      );
    }

    const verificationKey = buildVerificationKey('register', email);
    const verification = verificationStore.get(verificationKey);

    if (!verification) {
      return errorResponse(res, "Verification code not found", 404);
    }

    if (verification.expiresAt < Date.now()) {
      verificationStore.delete(verificationKey);
      return errorResponse(res, "Verification code has expired", 410);
    }

    if (verification.code !== String(code).trim()) {
      return errorResponse(res, "Invalid verification code", 401);
    }

    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    });

    if (existingUser) {
      verificationStore.delete(verificationKey);

      if (existingUser.email === email) {
        return errorResponse(res, "Email is already registered", 409);
      }

      return errorResponse(res, "Username already exists", 409);
    }

    const userRole = resolveRegistrationRole({
      requestedRole: role,
      adminSetupCode,
    });

    const user = await User.create({
      email,
      username,
      password,
      avatar,
      role: userRole,
    });

    verificationStore.delete(verificationKey);

    return successResponse(
      res,
      {
        user: serializeUser(user),
        token: signAuthToken(user._id),
      },
      "Registration successful",
      201
    );
  } catch (error) {
    return errorResponse(res, error.message, error.statusCode || 500);
  }
};

/**
 * Send password reset code.
 * POST /api/auth/forgot-password/send-code
 */
export const sendPasswordResetCode = async (req, res) => {
  try {
    if (!isDatabaseConnected()) {
      return databaseUnavailableResponse(res);
    }

    const email = normalizeEmail(req.body.email);

    if (!email || !EMAIL_REGEX.test(email)) {
      return errorResponse(res, "Valid email is required");
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !user.password) {
      return errorResponse(res, "No password login account was found for this email", 404);
    }

    const code = createVerificationCode();
    const verificationKey = buildVerificationKey('reset', email);

    verificationStore.set(verificationKey, {
      code,
      expiresAt: Date.now() + CODE_EXPIRES_MS,
    });

    try {
      await sendVerificationEmail(email, code, 'reset');
    } catch (error) {
      verificationStore.delete(verificationKey);
      throw error;
    }

    console.log(
      `[${new Date().toISOString()}] Password reset code generated - Email: ${email}, Code: ${code}`
    );

    return successResponse(
      res,
      {
        email,
        expiresIn: CODE_EXPIRES_MS / 1000,
        emailBypassed: isEmailBypassed(),
      },
      isEmailBypassed()
        ? "Password reset code generated in development mode"
        : "Password reset code sent"
    );
  } catch (error) {
    return errorResponse(res, error.message, error.statusCode || 500);
  }
};

/**
 * Verify password reset code and save the new password.
 * POST /api/auth/forgot-password/reset
 */
export const resetPasswordWithCode = async (req, res) => {
  try {
    if (!isDatabaseConnected()) {
      return databaseUnavailableResponse(res);
    }

    const email = normalizeEmail(req.body.email);
    const code = String(req.body.code || '').trim();
    const newPassword = String(req.body.newPassword || '');

    if (!email || !EMAIL_REGEX.test(email)) {
      return errorResponse(res, "Valid email is required");
    }

    if (!code || !newPassword) {
      return errorResponse(res, "Email, code and new password are required");
    }

    if (newPassword.length < 6) {
      return errorResponse(res, "Password must be at least 6 characters");
    }

    const verificationKey = buildVerificationKey('reset', email);
    const verification = verificationStore.get(verificationKey);

    if (!verification) {
      return errorResponse(res, "Password reset code not found", 404);
    }

    if (verification.expiresAt < Date.now()) {
      verificationStore.delete(verificationKey);
      return errorResponse(res, "Password reset code has expired", 410);
    }

    if (verification.code !== code) {
      return errorResponse(res, "Invalid password reset code", 401);
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !user.password) {
      verificationStore.delete(verificationKey);
      return errorResponse(res, "No password login account was found for this email", 404);
    }

    user.password = newPassword;
    await user.save();
    verificationStore.delete(verificationKey);

    return successResponse(res, { email }, "Password reset successful");
  } catch (error) {
    return errorResponse(res, error.message, error.statusCode || 500);
  }
};
