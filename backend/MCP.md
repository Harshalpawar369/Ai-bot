# Ai-bot MCP server

The backend includes a local Model Context Protocol (MCP) server using the official TypeScript SDK's stdio transport. It exposes the existing Gemini/Pinecone-backed chat behavior to MCP clients without opening another network endpoint.

## Configure

The server loads `backend/.env` and requires the same database and AI provider settings used by the backend. Set `MCP_USER_ID` to the MongoDB ObjectId of the one account this MCP process is allowed to access. The server validates that account at startup; it does not accept a user ID from tool calls.

Keep the backend `.env` file private. Start a separate MCP process with a different `MCP_USER_ID` for each account that needs access.

## Run

From the `backend` directory:

```powershell
npm run mcp
```

An MCP client should launch this command as a stdio server. Example client configuration:

```json
{
  "mcpServers": {
    "ai-bot": {
      "command": "node",
      "args": ["C:\\path\\to\\Ai-bot\\backend\\src\\mcp\\server.mjs"],
      "env": {
        "MCP_USER_ID": "YOUR_MONGODB_USER_OBJECT_ID"
      }
    }
  }
}
```

The server reads the database and provider credentials from `backend/.env`; `MCP_USER_ID` can also be set there instead of in the client configuration.

## Tools

- `list_chats`: lists up to 50 recent chats for the configured account.
- `get_chat_history`: reads up to 100 recent messages from one of that account's chats.
- `chat`: sends a message and persists both the question and answer. Omit `chatId` to create a chat whose title comes from the first question. AI provider usage may incur charges.

All tools scope database queries to the configured account. Tool inputs are validated with Zod. MCP clients should make tool availability and invocations visible to users and obtain confirmation before calling `chat`. The stdio protocol uses stdout exclusively; startup and diagnostic messages go to stderr.
