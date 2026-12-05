const chatModel = require("../models/chat.model.js");
const messageModel = require("../models/message.model.js");
const aiService = require("../services/ai.service.js");
const { createMemory, queryMemory } = require("../services/vector.server.js");
const mongoose = require("mongoose");

async function createChat(req, res) {
  try {
    const { title } = req.body;
    const user = req.user;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Chat title is required" });
    }

    const chat = await chatModel.create({
      user: user._id,
      title,
    });

    res.status(201).json({
      message: "Chat created successfully",
      chat: {
        _id: chat._id,
        title: chat.title,
        lastActivity: chat.lastActivity,
        user: {
            user: chat.user,
        }
      },
    });
  } catch (error) {
    console.error("Error creating chat:", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

async function sendMessage(req, res) {
  try {
    const { chatId } = req.params;
    const { message } = req.body;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(chatId)) {
      return res.status(404).json({ message: "Chat not found" });
    }

    const chat = await chatModel.findOne({ _id: chatId, user: req.user._id });
    if (!chat) {
      return res.status(404).json({ message: "Chat not found" });
    }

    const messageText = message.trim();
    const userVectors = await aiService.generateEmbedding(messageText);
    let memories;

    try {
      memories = await queryMemory({
        queryVector: userVectors,
        limit: 3,
        metadata: { userId: req.user._id.toString() },
      });
    } catch (error) {
      console.error("Error querying Pinecone memory:", error);
      return res.status(503).json({ message: "Chat memory is currently unavailable" });
    }

    const chatHistory = await messageModel
      .find({ chat: chat._id, user: req.user._id })
      .sort({ createdAt: -1, _id: -1 })
      .limit(20)
      .lean();

    const memoryContext = memories
      .map((item) => item.metadata?.text)
      .filter((text) => typeof text === "string" && text.length > 0)
      .join("\n");
    const conversation = [
      ...(memoryContext
        ? [{ role: "user", parts: [{ text: `Relevant previous messages:\n${memoryContext}` }] }]
        : []),
      ...chatHistory.reverse().map((item) => ({
        role: item.role,
        parts: [{ text: item.content }],
      })),
      { role: "user", parts: [{ text: messageText }] },
    ];
    const responseText = await aiService.generateResponse(conversation);

    const [userMessage, assistantMessage] = await messageModel.create([
      {
        chat: chat._id,
        user: req.user._id,
        content: messageText,
        role: "user",
      },
      {
        chat: chat._id,
        user: req.user._id,
        content: responseText,
        role: "model",
      },
    ]);

    chat.lastActivity = new Date();
    await chat.save();

    let memoryIndexed = true;
    try {
      const responseVectors = await aiService.generateEmbedding(responseText);
      await Promise.all([
        createMemory({
          vectors: userVectors,
          messageId: userMessage._id,
          metadata: {
            chatId: chat._id.toString(),
            userId: req.user._id.toString(),
            text: messageText,
            role: "user",
          },
        }),
        createMemory({
          vectors: responseVectors,
          messageId: assistantMessage._id,
          metadata: {
            chatId: chat._id.toString(),
            userId: req.user._id.toString(),
            text: responseText,
            role: "model",
          },
        }),
      ]);
    } catch (error) {
      memoryIndexed = false;
      console.error("Messages saved, but Pinecone indexing failed:", error);
    }

    return res.status(201).json({
      userMessage,
      assistantMessage,
      memoryIndexed,
      ...(memoryIndexed ? {} : { warning: "Messages were saved, but chat memory could not be indexed" }),
    });
  } catch (error) {
    console.error("Error sending chat message:", error);
    return res.status(500).json({ message: "Unable to process message" });
  }
}

async function getChats(req, res) {
  try {
    const chats = await chatModel
      .find({ user: req.user._id })
      .sort({ lastActivity: -1, updatedAt: -1 })
      .select("_id title lastActivity")
      .lean();

    return res.status(200).json({ chats });
  } catch (error) {
    console.error("Error loading chats:", error);
    return res.status(500).json({ message: "Unable to load chats" });
  }
}

async function getChatMessages(req, res) {
  try {
    const { chatId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(chatId)) {
      return res.status(404).json({ message: "Chat not found" });
    }

    const chat = await chatModel.findOne({ _id: chatId, user: req.user._id }).select("_id");
    if (!chat) {
      return res.status(404).json({ message: "Chat not found" });
    }

    const messages = await messageModel
      .find({ chat: chat._id, user: req.user._id })
      .sort({ createdAt: 1, _id: 1 })
      .lean();

    return res.status(200).json({ messages });
  } catch (error) {
    console.error("Error loading chat messages:", error);
    return res.status(500).json({ message: "Unable to load chat messages" });
  }
}

module.exports = {
  createChat,
  sendMessage,
  getChats,
  getChatMessages,
};