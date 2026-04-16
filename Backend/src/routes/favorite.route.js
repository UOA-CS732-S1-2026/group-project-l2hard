import express from "express";
import protect from "../middleware/auth.middleware.js";
import {
    addFavorite,
    removeFavorite,
    getMyFavorites
} from "../controllers/favorite.controller.js";

const router = express.Router();

router.use(protect);

router.post("/", addFavorite);
router.delete("/:restaurantId", removeFavorite);
router.get("/", getMyFavorites);

export default router;
