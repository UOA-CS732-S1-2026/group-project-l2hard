import User from "../models/User.model.js";
import mongoose from "mongoose";
import { verifyAuthToken } from "../services/auth/token.service.js";

const unauthorized = (res, msg = "Not authorized") => {
    return res.status(401).json({
        code: 401,
        msg,
        data: null
    });
};

export const protect = async (req, res, next) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({
                code: 503,
                msg: "Database is unavailable. Please try again later.",
                data: null
            });
        }

        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return unauthorized(res, "Missing or invalid authorization header");
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return unauthorized(res, "Missing token");
        }

        const decoded = verifyAuthToken(token);

        const user = await User.findById(decoded.id).select("-password");

        if (!user) {
            return unauthorized(res, "User not found");
        }

        req.user = user;
        next();
    } catch (error) {
        if (error.name === "JsonWebTokenError") {
            return unauthorized(res, "Invalid token");
        }

        if (error.name === "TokenExpiredError") {
            return unauthorized(res, "Token expired");
        }

        return res.status(500).json({
            code: 500,
            msg: "Authentication failed",
            data: null
        });
    }
};


export const optionalProtect = async (req, res, next) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return next();
        }

        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return next();
        }

        const token = authHeader.split(" ")[1];
        if (!token) return next();

        const decoded = verifyAuthToken(token);

        const user = await User.findById(decoded.id).select("-password");
        if (user) req.user = user;

        return next();
    } catch (error) {
        return next();
    }
};

export default protect;
