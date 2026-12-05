const express = require("express");
const authMiddleware = require("../middlewares/user.middleware.js");
const chatConroller = require("../controllers/chat.controller.js");

const router = express.Router();

router.get("/", authMiddleware.authRoleMiddleware, chatConroller.getChats);
router.post("/", authMiddleware.authRoleMiddleware, chatConroller.createChat);
router.get("/:chatId/messages", authMiddleware.authRoleMiddleware, chatConroller.getChatMessages);
router.post("/:chatId/messages", authMiddleware.authRoleMiddleware, chatConroller.sendMessage);

module.exports = router;