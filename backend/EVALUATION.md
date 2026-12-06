# Chatbot evaluation

## What to use

- **MCP Inspector** is the interactive application for checking that the stdio server starts, lists its tools, and returns tool results. It checks MCP connectivity and tool behavior, not whether an AI answer is factually correct.
- **Promptfoo** is the recommended framework for repeatable answer-quality evaluations and larger question/reference datasets. Its MCP integration can invoke this server; see the [Promptfoo MCP provider guide](https://www.promptfoo.dev/docs/providers/mcp/).
- This repository's `eval/test.js` is a small **Node.js `node:test` integration evaluation**. It calls the chatbot through the official MCP JSON-RPC protocol over stdio and checks expected answer terms plus Pinecone indexing. It is intentionally not an LLM-as-a-judge test.

The sample cases are generic smoke checks. Replace or extend `eval/cases.json` with questions whose correct answers you can verify against your knowledge base. Use multiple paraphrases and expected key facts; matching keywords is a deterministic check, not a full semantic-accuracy score.

For interactive MCP inspection, run this from `backend` after configuring `MCP_USER_ID`:

```powershell
npx @modelcontextprotocol/inspector node src/mcp/server.mjs
```

## Run a live evaluation

Live evaluation calls Gemini, writes each question and answer to MongoDB/Pinecone, and may incur provider charges. It is disabled unless explicitly enabled:

```powershell
$env:RUN_LIVE_EVAL = "1"
npm run eval
```

Set `MCP_USER_ID` in `backend/.env` first. The evaluation launches the MCP stdio server as a child process and uses the configured account. Each case starts a new chat.
