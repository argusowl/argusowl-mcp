# Installing the ArgusOwl MCP server (for AI agents such as Cline)

ArgusOwl is a hosted remote MCP server. Nothing has to be cloned, built or installed, and no API key is needed.

## Recommended: connect to the remote server

Add this entry to the MCP settings file (in Cline: `cline_mcp_settings.json`, opened from MCP Servers > Configure):

```json
{
  "mcpServers": {
    "argusowl": {
      "type": "streamableHttp",
      "url": "https://mcp.argusowl.com/mcp",
      "disabled": false,
      "autoApprove": ["list_checks", "explain_check"]
    }
  }
}
```

Set `"type": "streamableHttp"` explicitly. Without it Cline falls back to the legacy SSE transport, which this server does not use.

## Alternative: local stdio bridge

For clients that only start local commands. Requires Node.js 18 or newer.

```json
{
  "mcpServers": {
    "argusowl": {
      "command": "npx",
      "args": ["-y", "github:argusowl/argusowl-mcp"]
    }
  }
}
```

## Check that it works

1. The server lists 6 tools: `scan_website`, `get_scan_report`, `show_scan_report`, `explain_check`, `list_checks`, `verify_report_hash`.
2. Call `list_checks` with no arguments: it returns the catalogue of checks.
3. Call `scan_website` with `{"url": "example.com"}`. A scan reads only public pages and takes up to about a minute; if it is still running, call `get_scan_report` with the returned `scan_id`.

## Notes

- Scans are passive: the server opens public pages like a visitor and never logs in, submits forms or sends messages.
- Limit: 10 new scans per day per caller. Results are technical findings, not legal advice.
- Docs: https://argusowl.com/mcp
