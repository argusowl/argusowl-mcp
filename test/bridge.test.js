"use strict";
// Runs the bridge against a local fake MCP endpoint and checks what it sends and relays.
const { test } = require("node:test");
const assert = require("node:assert");
const http = require("node:http");
const { spawn } = require("node:child_process");
const path = require("node:path");

function fakeServer() {
  const seen = [];
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const msg = JSON.parse(body);
      seen.push({ headers: req.headers, msg });
      if (msg.id === undefined) return res.writeHead(202).end();
      if (msg.method === "initialize") {
        res.writeHead(200, { "content-type": "application/json" });
        return res.end(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result: { protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "argusowl", version: "1" } } }));
      }
      if (msg.method === "tools/call") {
        // SSE answer with a progress notification first.
        res.writeHead(200, { "content-type": "text/event-stream" });
        res.write(`data: ${JSON.stringify({ jsonrpc: "2.0", method: "notifications/progress", params: { progress: 1 } })}\n\n`);
        return res.end(`data: ${JSON.stringify({ jsonrpc: "2.0", id: msg.id, result: { content: [], isError: false } })}\n\n`);
      }
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result: { tools: [] } }));
    });
  });
  return new Promise((r) => server.listen(0, "127.0.0.1", () => r({ server, seen, url: `http://127.0.0.1:${server.address().port}/mcp` })));
}

function runBridge(url, lines) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [path.join(__dirname, "..", "bin", "argusowl-mcp.js")], { env: { ...process.env, ARGUSOWL_MCP_URL: url } });
    let out = "";
    p.stdout.on("data", (c) => (out += c));
    p.on("close", () => resolve(out.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l))));
    for (const l of lines) p.stdin.write(JSON.stringify(l) + "\n");
    p.stdin.end();
  });
}

test("legacy session: initialize, notification, tools/list with the agreed version header", async () => {
  const { server, seen, url } = await fakeServer();
  const out = await runBridge(url, [
    { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
  ]);
  server.close();
  assert.deepStrictEqual(out.map((m) => m.id).sort(), [1, 2]);
  const list = seen.find((s) => s.msg.method === "tools/list");
  assert.strictEqual(list.headers["mcp-protocol-version"], "2025-06-18");
  assert.strictEqual(seen.find((s) => s.msg.method === "initialize").headers["mcp-protocol-version"], undefined);
});

test("modern request: mirrors Mcp-Method and Mcp-Name, relays SSE messages", async () => {
  const { server, seen, url } = await fakeServer();
  const meta = { "io.modelcontextprotocol/protocolVersion": "2026-07-28" };
  const out = await runBridge(url, [{ jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "scan_website", arguments: { url: "shop.de" }, _meta: meta } }]);
  server.close();
  const h = seen[0].headers;
  assert.strictEqual(h["mcp-protocol-version"], "2026-07-28");
  assert.strictEqual(h["mcp-method"], "tools/call");
  assert.strictEqual(h["mcp-name"], "scan_website");
  assert.strictEqual(out.length, 2);
  assert.strictEqual(out[0].method, "notifications/progress");
  assert.strictEqual(out[1].id, 7);
});

test("unreachable endpoint gives a JSON-RPC error, not a crash", async () => {
  const out = await runBridge("http://127.0.0.1:9/mcp", [{ jsonrpc: "2.0", id: 3, method: "tools/list", params: {} }]);
  assert.strictEqual(out[0].id, 3);
  assert.match(out[0].error.message, /not reachable/);
});
