import assert from "node:assert/strict";
import test from "node:test";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { createMcpServer } from "../src/mcp/server.mjs";

test("MCP tools use only the configured account and speak the MCP protocol", async () => {
  const userId = "0123456789abcdef01234567";
  const chatId = "abcdef0123456789abcdef01";
  let listedUser;
  let historyChatFilter;
  let historyMessageFilter;
  let sentMessage;

  const chatModel = {
    find(filter) {
      listedUser = filter.user;
      return {
        sort() { return this; },
        select() { return this; },
        limit() { return this; },
        async lean() {
          return [{ _id: { toString: () => chatId }, title: "Example chat", lastActivity: new Date(0) }];
        },
      };
    },
    findOne(filter) {
      historyChatFilter = filter;
      return {
        select() { return this; },
        async lean() {
          return { _id: { toString: () => chatId }, title: "Example chat" };
        },
      };
    },
  };
  const messageModel = {
    find(filter) {
      historyMessageFilter = filter;
      return {
        sort() { return this; },
        limit() { return this; },
        async lean() {
          return [{
            _id: { toString: () => "111111111111111111111111" },
            role: "user",
            content: "Hello",
            createdAt: new Date(0),
          }];
        },
      };
    },
  };
  const chatService = {
    async sendChatMessage(args) {
      sentMessage = args;
      return {
        chat: { _id: { toString: () => chatId }, title: "Hello" },
        userMessage: { content: args.message },
        assistantMessage: { content: "Hi there" },
        memoryIndexed: true,
      };
    },
  };

  const server = createMcpServer({ userId, chatModel, messageModel, chatService });
  const [client, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([client.start(), server.connect(serverTransport)]);

  async function request(id, method, params) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timed out: ${method}`)), 5000);
      client.onmessage = (message) => {
        if (message.id === id) {
          clearTimeout(timer);
          resolve(message);
        }
      };
      client.send({ jsonrpc: "2.0", id, method, params }).catch(reject);
    });
  }

  try {
    const initialized = await request(1, "initialize", {
      protocolVersion: "2025-11-25",
      capabilities: {},
      clientInfo: { name: "test-client", version: "1.0.0" },
    });
    assert.ok(initialized.result);
    await client.send({ jsonrpc: "2.0", method: "notifications/initialized" });

    const tools = await request(2, "tools/list", {});
    assert.deepEqual(
      tools.result.tools.map((tool) => tool.name),
      ["list_chats", "get_chat_history", "chat"],
    );

    const chats = await request(3, "tools/call", {
      name: "list_chats",
      arguments: {},
    });
    assert.equal(listedUser, userId);
    assert.equal(JSON.parse(chats.result.content[0].text).chats[0].id, chatId);

    const history = await request(4, "tools/call", {
      name: "get_chat_history",
      arguments: { chatId },
    });
    assert.deepEqual(historyChatFilter, { _id: chatId, user: userId });
    assert.equal(historyMessageFilter.chat.toString(), chatId);
    assert.equal(historyMessageFilter.user, userId);
    assert.equal(JSON.parse(history.result.content[0].text).messages[0].content, "Hello");

    await request(5, "tools/call", {
      name: "chat",
      arguments: { message: "New question" },
    });
    assert.equal(sentMessage.userId, userId);
    assert.equal(sentMessage.chatId, undefined);
  } finally {
    await server.close();
    await client.close();
  }
});
