import express from "express";
import {
    login,
    sendVerificationCode,
    verifyCodeAndRegister
} from "../controllers/auth.controller.js";

const router = express.Router();

router.post("/login", login);
router.post("/send-code", sendVerificationCode);
router.post("/verify-code", verifyCodeAndRegister);

export default router;
