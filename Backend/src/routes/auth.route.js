import express from "express";
import {
    login,
    sendVerificationCode,
    verifyCodeAndRegister,
    getCurrentUser,
    sendPasswordResetCode,
    resetPasswordWithCode
} from "../controllers/auth.controller.js";
// 引入刚刚拆分出来的 Google 控制器
import { googleLogin } from "../controllers/google_auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";


const router = express.Router();

router.post("/login", login);
router.post("/send-code", sendVerificationCode);
router.post("/verify-code", verifyCodeAndRegister);
router.post("/google", googleLogin);
router.post("/forgot-password/send-code", sendPasswordResetCode);
router.post("/forgot-password/reset", resetPasswordWithCode);
router.get("/me", protect, getCurrentUser);

export default router;


