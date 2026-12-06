const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const path = require("node:path");
const { createInterface } = require("node:readline");
const { test } = require("node:test");
const dotenv = require("dotenv");
const cases = require("./cases.json");

const backendDirectory = path.resolve(__dirname, "..");
const runLiveEval = process.env.RUN_LIVE_EVAL === "1";

test(
  "chatbot answers match the configured evaluation cases through MCP stdio",
  { skip: !runLiveEval, timeout: 180_000 },
  async () => {
    dotenv.config({
      path: path.join(backendDirectory, ".env"),
      quiet: true,
    });

    assert.ok(process.env.MCP_USER_ID, "Set MCP_USER_ID in backend/.env before running the live eval");
    assert.ok(cases.length > 0, "Add at least one evaluation case to eval/cases.json");

    const child = spawn(
      process.execPath,
      [path.join(backendDirectory, "src", "mcp", "server.mjs")],
      {
        cwd: backendDirectory,
        env: process.env,
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
    const output = createInterface({ input: child.stdout });
    const pending = new Map();
    let nextRequestId = 0;
    let stderr = "";

    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });

    const closed = new Promise((resolve) => {
      child.once("close", (code, signal) => resolve({ code, signal }));
    });

    function rejectPending(error) {
      for (const [id, request] of pending) {
        clearTimeout(request.timer);
        pending.delete(id);
        request.reject(error);
      }
    }

    child.once("error", (error) => rejectPending(error));
    child.once("close", (code) => {
      if (pending.size > 0) {
        rejectPending(
          new Error(`MCP server exited before replying (code ${code}). ${stderr}`),
        );
      }
    });

    output.on("line", (line) => {
      let message;
      try {
        message = JSON.parse(line);
      } catch {
        rejectPending(new Error("MCP server wrote non-JSON data to stdout"));
        return;
      }

      const request = pending.get(message.id);
      if (!request) return;

      clearTimeout(request.timer);
      pending.delete(message.id);
      if (message.error) {
        request.reject(new Error(message.error.message || "MCP request failed"));
      } else {
        request.resolve(message.result);
      }
    });

    function sendRequest(method, params) {
      const id = ++nextRequestId;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`Timed out waiting for MCP ${method}`));
          child.stdin.end();
        }, 90_000);
        pending.set(id, { resolve, reject, timer });
        child.stdin.write(
          `${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`,
        );
      });
    }

    try {
      const initialized = await sendRequest("initialize", {
        protocolVersion: "2025-11-25",
        capabilities: {},
        clientInfo: { name: "ai-bot-eval", version: "1.0.0" },
      });
      assert.ok(initialized.serverInfo, "MCP initialization did not return server info");

      child.stdin.write(
        `${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`,
      );
      const { tools } = await sendRequest("tools/list", {});
      assert.ok(tools.some((tool) => tool.name === "chat"), "MCP chat tool is not available");

      for (const evaluationCase of cases) {
        const result = await sendRequest("tools/call", {
          name: "chat",
          arguments: { message: evaluationCase.question },
        });
        assert.equal(
          result.isError,
          false,
          `${evaluationCase.id}: MCP chat call failed`,
        );

        const responseText = result.content
          .filter((item) => item.type === "text")
          .map((item) => item.text)
          .join("\n");
        const chatResult = JSON.parse(responseText);
        assert.ok(chatResult.response?.trim(), `${evaluationCase.id}: response was empty`);
        assert.equal(
          chatResult.memoryIndexed,
          true,
          `${evaluationCase.id}: answer was saved but not indexed in Pinecone`,
        );

        for (const expectedTerm of evaluationCase.expectedTerms) {
          assert.ok(
            chatResult.response.toLocaleLowerCase().includes(expectedTerm.toLocaleLowerCase()),
            `${evaluationCase.id}: expected "${expectedTerm}" in response: ${chatResult.response}`,
          );
        }

        console.log(`PASS ${evaluationCase.id}`);
      }
    } finally {
      child.stdin.end();
      const exit = await closed;
      output.close();
      assert.equal(exit.code, 0, `MCP server exited with code ${exit.code}. ${stderr}`);
    }
  },
);
