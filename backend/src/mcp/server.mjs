import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import path from "node:path";
import * as z from "zod/v4";

const envPath = fileURLToPath(new URL("../../.env", import.meta.url));
dotenv.config({ path: envPath, quiet: true });

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Expected a MongoDB ObjectId");

function toolResult(value) {
  return { content: [{ type: "text", text: JSON.stringify(value) }] };
}

function toolError(message) {
  return { content: [{ type: "text", text: message }], isError: true };
}

export function createMcpServer({ userId, chatModel, messageModel, chatService }) {
  const server = new McpServer({
    name: "ai-bot",
    version: "1.0.0",
  });

  server.registerTool(
    "list_chats",
    {
      title: "List chats",
      description: "List recent chats belonging to the configured Ai-bot account.",
      inputSchema: z.object({
        limit: z.number().int().min(1).max(50).optional(),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ limit = 20 }) => {
      try {
        const chats = await chatModel
          .find({ user: userId })
          .sort({ lastActivity: -1, updatedAt: -1 })
          .select("_id title lastActivity")
          .limit(limit)
          .lean();

        return toolResult({
          chats: chats.map((chat) => ({
            id: chat._id.toString(),
            title: chat.title,
            lastActivity: chat.lastActivity,
          })),
        });
      } catch (error) {
        console.error("MCP list_chats failed:", error);
        return toolError("Unable to load chats.");
      }
    },
  );

  server.registerTool(
    "get_chat_history",
    {
      title: "Get chat history",
      description: "Read the most recent messages from a chat owned by the configured Ai-bot account.",
      inputSchema: z.object({
        chatId: objectIdSchema,
        limit: z.number().int().min(1).max(100).optional(),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ chatId, limit = 50 }) => {
      try {
        const chat = await chatModel
          .findOne({ _id: chatId, user: userId })
          .select("_id title")
          .lean();
        if (!chat) {
          return toolError("Chat not found or not accessible.");
        }

        const messages = await messageModel
          .find({ chat: chat._id, user: userId })
          .sort({ createdAt: -1, _id: -1 })
          .limit(limit)
          .lean();

        return toolResult({
          chat: { id: chat._id.toString(), title: chat.title },
          messages: messages.reverse().map((message) => ({
            id: message._id.toString(),
            role: message.role,
            content: message.content,
            createdAt: message.createdAt,
          })),
        });
      } catch (error) {
        console.error("MCP get_chat_history failed:", error);
        return toolError("Unable to load chat history.");
      }
    },
  );

  server.registerTool(
    "chat",
    {
      title: "Chat with Ai-bot",
      description:
        "Send a message to Ai-bot and persist the question and answer. Omit chatId to start a chat titled from the first question. This calls the configured AI provider and may incur usage charges.",
      inputSchema: z.object({
        message: z.string().trim().min(1).max(10000),
        chatId: objectIdSchema.optional(),
      }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async ({ message, chatId }) => {
      try {
        const result = await chatService.sendChatMessage({
          userId,
          chatId,
          message,
        });

        return toolResult({
          chatId: result.chat._id.toString(),
          title: result.chat.title,
          question: result.userMessage.content,
          response: result.assistantMessage.content,
          memoryIndexed: result.memoryIndexed,
          ...(result.memoryIndexed
            ? {}
            : { warning: "Messages were saved, but chat memory could not be indexed." }),
        });
      } catch (error) {
        console.error("MCP chat failed:", error);
        if (error.code === "CHAT_NOT_FOUND") {
          return toolError("Chat not found or not accessible.");
        }
        if (error.code === "MEMORY_UNAVAILABLE") {
          return toolError("Chat memory is unavailable; the message was not sent.");
        }
        return toolError("Unable to process the chat message.");
      }
    },
  );

  return server;
}

async function start() {
  const mongooseModule = await import("mongoose");
  const mongoose = mongooseModule.default;
  const userModel = (await import("../models/user.model.js")).default;
  const chatModel = (await import("../models/chat.model.js")).default;
  const messageModel = (await import("../models/message.model.js")).default;
  const chatService = (await import("../services/chat.service.js")).default;

  const mongoUri = process.env.MONGO_URI;
  const configuredUserId = process.env.MCP_USER_ID;
  if (!mongoUri) {
    throw new Error("MONGO_URI is required to start the MCP server.");
  }
  if (!configuredUserId || !mongoose.Types.ObjectId.isValid(configuredUserId)) {
    throw new Error("Set MCP_USER_ID to the MongoDB ObjectId of the account this server may access.");
  }

  await mongoose.connect(mongoUri);
  const user = await userModel.findById(configuredUserId).select("_id").lean();
  if (!user) {
    throw new Error("MCP_USER_ID does not match an existing account.");
  }

  const server = createMcpServer({
    userId: user._id,
    chatModel,
    messageModel,
    chatService,
  });

  console.error("Ai-bot MCP server running on stdio.");
  const stdinClosed = new Promise((resolve) => process.stdin.once("end", resolve));
  const stdioHandle = serveStdio(() => server, {
    onerror: (error) => console.error("MCP transport error:", error.message),
  });
  await stdinClosed;
  await stdioHandle.close();
  await mongoose.disconnect();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  start().catch((error) => {
    console.error("Could not start Ai-bot MCP server:", error.message);
    process.exitCode = 1;
  });
}
