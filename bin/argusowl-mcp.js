#!/usr/bin/env node
// ArgusOwl MCP: stdio bridge to the hosted ArgusOwl MCP server (Streamable HTTP).
// For MCP clients that only start local (stdio) servers. Zero dependencies, Node 18+.
// Each JSON-RPC line from stdin is sent as one POST; the answer is written to stdout as one line.
// Nothing is stored locally. Set ARGUSOWL_MCP_URL to use another endpoint.
"use strict";

const ENDPOINT = process.env.ARGUSOWL_MCP_URL || "https://mcp.argusowl.com/mcp";
const VERSION = require("../package.json").version;
const META_VERSION = "io.modelcontextprotocol/protocolVersion";

/** Protocol version agreed in a legacy initialize, sent as a header afterwards. */
let legacyVersion = null;

function headerValue(v) {
  // Spec "Value Encoding": non-ASCII or padded values go as =?base64?...?=
  return /^[\x20-\x7e]*$/.test(v) && v.trim() === v && !/^=\?base64\?.*\?=$/.test(v) ? v : `=?base64?${Buffer.from(v, "utf8").toString("base64")}?=`;
}

function headersFor(msg) {
  const h = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    "user-agent": `argusowl-mcp/${VERSION} (stdio bridge)`,
  };
  const meta = msg && msg.params && msg.params._meta;
  const modern = meta && typeof meta[META_VERSION] === "string" ? meta[META_VERSION] : null;
  const version = modern || (msg.method === "initialize" ? null : legacyVersion);
  if (version) h["mcp-protocol-version"] = version;
  if (modern) {
    h["mcp-method"] = msg.method;
    const name = msg.params.name ?? msg.params.uri;
    if (typeof name === "string") h["mcp-name"] = headerValue(name);
  }
  return h;
}

function write(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

/** Reads a JSON body or the last JSON-RPC message of an SSE stream. */
async function readBody(res) {
  const type = res.headers.get("content-type") || "";
  const text = await res.text();
  if (!text) return null;
  if (!type.includes("text/event-stream")) return JSON.parse(text);
  const out = [];
  for (const block of text.split(/\r?\n\r?\n/)) {
    const data = block.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trimStart()).join("\n");
    if (data) out.push(JSON.parse(data));
  }
  return out;
}

async function forward(msg) {
  const isRequest = msg && msg.id !== undefined && msg.id !== null && typeof msg.method === "string";
  let res;
  try {
    res = await fetch(ENDPOINT, { method: "POST", headers: headersFor(msg), body: JSON.stringify(msg) });
  } catch (e) {
    if (isRequest) write({ jsonrpc: "2.0", id: msg.id, error: { code: -32603, message: `ArgusOwl is not reachable at ${ENDPOINT}: ${e.message}` } });
    return;
  }
  if (!isRequest) return; // notifications: 202, nothing to relay
  let body;
  try {
    body = await readBody(res);
  } catch {
    body = null;
  }
  const messages = Array.isArray(body) ? body : body ? [body] : [];
  if (messages.length === 0) {
    write({ jsonrpc: "2.0", id: msg.id, error: { code: -32603, message: `ArgusOwl answered HTTP ${res.status} without a JSON-RPC message` } });
    return;
  }
  for (const m of messages) {
    if (msg.method === "initialize" && m.id === msg.id && m.result && typeof m.result.protocolVersion === "string") legacyVersion = m.result.protocolVersion;
    write(m);
  }
}

let buffer = "";
let chain = Promise.resolve();
const pending = new Set();
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let nl;
  while ((nl = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, nl).trim();
    buffer = buffer.slice(nl + 1);
    if (!line) continue;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      write({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
      continue;
    }
    // Requests run concurrently (a scan may wait up to 55 s); initialize goes first so its version is known.
    if (msg.method === "initialize") chain = chain.then(() => forward(msg));
    else {
      const job = chain.then(() => forward(msg));
      pending.add(job);
      job.finally(() => pending.delete(job));
    }
  }
});
process.stdin.on("end", async () => {
  await chain;
  await Promise.all([...pending]);
  process.exit(0);
});
