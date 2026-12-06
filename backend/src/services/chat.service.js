const chatModel = require("../models/chat.model.js");
const messageModel = require("../models/message.model.js");
const aiService = require("./ai.service.js");
const { createMemory, queryMemory } = require("./vector.server.js");
const mongoose = require("mongoose");

class ChatServiceError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function titleFromMessage(message) {
  const characters = Array.from(message);
  return characters.length > 80
    ? `${characters.slice(0, 77).join("")}...`
    : message;
}

async function sendChatMessage({ userId, chatId, message }) {
  if (typeof message !== "string" || !message.trim()) {
    throw new ChatServiceError("INVALID_MESSAGE", "Message is required");
  }

  const messageText = message.trim();
  let chat = null;
  if (chatId) {
    if (!mongoose.Types.ObjectId.isValid(chatId)) {
      throw new ChatServiceError("CHAT_NOT_FOUND", "Chat not found");
    }

    chat = await chatModel.findOne({ _id: chatId, user: userId });
    if (!chat) {
      throw new ChatServiceError("CHAT_NOT_FOUND", "Chat not found");
    }
  }

  const userVectors = await aiService.generateEmbedding(messageText);
  let memories;
  try {
    memories = await queryMemory({
      queryVector: userVectors,
      limit: 3,
      metadata: { userId: userId.toString() },
    });
  } catch (error) {
    console.error("Error querying Pinecone memory:", error);
    throw new ChatServiceError("MEMORY_UNAVAILABLE", "Chat memory is currently unavailable");
  }

  const chatHistory = chat
    ? await messageModel
        .find({ chat: chat._id, user: userId })
        .sort({ createdAt: -1, _id: -1 })
        .limit(20)
        .lean()
    : [];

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
  if (typeof responseText !== "string" || !responseText.trim()) {
    throw new ChatServiceError("EMPTY_RESPONSE", "The AI returned an empty response");
  }

  if (!chat) {
    chat = await chatModel.create({
      user: userId,
      title: titleFromMessage(messageText),
    });
  } else if (chat.title === "New Chat" && chatHistory.length === 0) {
    chat.title = titleFromMessage(messageText);
  }

  const [userMessage, assistantMessage] = await messageModel.create([
    {
      chat: chat._id,
      user: userId,
      content: messageText,
      role: "user",
    },
    {
      chat: chat._id,
      user: userId,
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
          userId: userId.toString(),
          text: messageText,
          role: "user",
        },
      }),
      createMemory({
        vectors: responseVectors,
        messageId: assistantMessage._id,
        metadata: {
          chatId: chat._id.toString(),
          userId: userId.toString(),
          text: responseText,
          role: "model",
        },
      }),
    ]);
  } catch (error) {
    memoryIndexed = false;
    console.error("Messages saved, but Pinecone indexing failed:", error);
  }

  return {
    chat,
    userMessage,
    assistantMessage,
    memoryIndexed,
  };
}

module.exports = {
  ChatServiceError,
  sendChatMessage,
};
