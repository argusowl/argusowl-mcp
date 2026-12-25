<p align="center">
  <a href="https://argusowl.com/mcp">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
      <img src="assets/banner-light.svg" alt="ArgusOwl MCP: website and shop scanner for your AI assistant" width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://argusowl.com/mcp"><img src="https://img.shields.io/badge/website-argusowl.com-2563eb" alt="Website"></a>
  <a href="https://registry.modelcontextprotocol.io/v0/servers?search=com.argusowl/shop-scanner"><img src="https://img.shields.io/badge/MCP_Registry-com.argusowl%2Fshop--scanner-2563eb" alt="MCP Registry"></a>
  <a href="https://github.com/argusowl/argusowl-mcp/actions/workflows/test.yml"><img src="https://github.com/argusowl/argusowl-mcp/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2563eb" alt="MIT license"></a>
  <a href="https://glama.ai/mcp/servers/argusowl/argusowl-mcp"><img src="https://glama.ai/mcp/servers/argusowl/argusowl-mcp/badges/score.svg" alt="ArgusOwl on Glama"></a>
</p>

# ArgusOwl MCP server

Let your AI assistant check any website or online shop. ArgusOwl scans the public pages and returns a detailed report:
each problem by priority with what is wrong, why it matters, how to fix it step by step, who fixes it, the legal
provision with a link to the official text, and the evidence the scanner saw. Also: the site profile (platform,
market, language, currency), every tracker with its company and country, and what changed since the previous scan.

Findings are technical observations of public pages. They are not legal advice and not a statement of conformity.

## Quick start

Hosted endpoint (Streamable HTTP, no sign-in, nothing to install):

```text
https://mcp.argusowl.com/mcp
```

[![Add to Cursor](https://img.shields.io/badge/Cursor-Add_server-0b1220?style=for-the-badge)](https://cursor.com/install-mcp?name=argusowl&config=eyJ1cmwiOiJodHRwczovL21jcC5hcmd1c293bC5jb20vbWNwIn0%3D)
[![Add to VS Code](https://img.shields.io/badge/VS_Code-Add_server-2563eb?style=for-the-badge)](https://insiders.vscode.dev/redirect/mcp/install?name=argusowl&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fmcp.argusowl.com%2Fmcp%22%7D)

Claude and other clients: see [Set up](#set-up). Then ask:

> Scan shop.example and tell me what to fix first.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/example-dark.svg">
  <img src="assets/example-light.svg" alt="Example: the assistant is asked to scan shop.example and answers with problems by priority and how to fix them" width="100%">
</picture>

## Tools

| Tool | What it does |
|---|---|
| `scan_website` | Scans a website or shop (domain or any URL of it) and returns the report. Waits up to 40 seconds (55 at most); if the scan is still running, the answer has the `scan_id`. Streams progress to clients that send a `progressToken`. A site scanned in the last 24 hours returns the saved result. Optional `country`, `region` (`eu`/`us`), `locale` (`en`, `de`, `pl`). |
| `get_scan_report` | Report of a scan by `scan_id`. `include: "all"` also lists checks that passed, could not run (with the reason) or did not apply, and every page read. |
| `show_scan_report` | Shows the report as an interactive card (MCP Apps, `ui://argusowl/report-v1.html`) in clients that support it, such as ChatGPT and Claude. |
| `explain_check` | Explains a check by id, code or finding ref (`PRICE_REF_30D`, `P1`, `AO-P1`): what it looks at, why it matters, fix steps, legal provisions for a country. |
| `list_checks` | Every check with code, module, countries, which state counts as a problem, priority and legal reference. Filter by `country`. |
| `verify_report_hash` | Checks whether a SHA-256 printed on an ArgusOwl report belongs to a finished run and whether its seal is intact. |

Prompts: `audit_website` (scan and explain a site) and `fix_plan` (a fix plan grouped by who fixes what).

The scan is passive, like a visitor's browser: it reads public pages, follows robots.txt and its crawl delay,
identifies itself as `ArgusOwlScanner`, never logs in, never submits forms, never writes into a chat widget and never
bypasses bot protection. `scan_website` is marked `readOnlyHint: false` because it queues a scan and stores its result;
all other tools only read ArgusOwl's own data.

### What is checked

- **Prices**: lowest price of the last 30 days next to a discount (EU Omnibus), unit price, tax and shipping note,
  countdown timers and "only N left", discount claims, crossed-out prices for US sales.
- **Legal pages**: imprint, terms, withdrawal information, model form and withdrawal button, cancel button for
  subscriptions, privacy policy, consumer dispute resolution notice, outdated references.
- **Cookies and trackers**: consent banner, reject on the first layer, cookies and trackers before consent and
  after reject, trackers named in the privacy policy, remote Google Fonts.
- **Accessibility**: accessibility statement (European Accessibility Act, BFSG) and an automated axe test.
- **Product data**: GPSR manufacturer details, guarantee notice, green claims, review verification notice.
- **Security basics**: HTTPS and HSTS, DMARC, JavaScript libraries with known vulnerabilities.
- **AI chatbot**: "you are talking to an AI" disclosure (EU AI Act Art. 50), what the chat stores and contacts before
  consent, accessibility of the chat window. The chat is only opened and read, no message is sent.

`list_checks` returns the current list with legal references.

## Set up

### Claude (web, desktop, mobile)

Settings → Connectors → Add custom connector → URL `https://mcp.argusowl.com/mcp`. No sign-in.

### Claude Code

```bash
claude mcp add --transport http argusowl https://mcp.argusowl.com/mcp
```

### Cursor, VS Code, Windsurf and other clients with remote servers

```json
{
  "mcpServers": {
    "argusowl": { "url": "https://mcp.argusowl.com/mcp" }
  }
}
```

### Cline

In `cline_mcp_settings.json` set the transport type, otherwise Cline uses the legacy SSE transport:

```json
{
  "mcpServers": {
    "argusowl": { "type": "streamableHttp", "url": "https://mcp.argusowl.com/mcp" }
  }
}
```

Step-by-step notes for AI agents that install servers: [llms-install.md](llms-install.md).

### Clients that only run local (stdio) servers

```json
{
  "mcpServers": {
    "argusowl": { "command": "npx", "args": ["-y", "github:argusowl/argusowl-mcp"] }
  }
}
```

This repository is a small stdio bridge (no dependencies, Node 18+, needs `git` for the command above) that forwards each
message to the hosted endpoint. The scanner itself is a hosted service and is not part of this repository.
`ARGUSOWL_MCP_URL` points it elsewhere.

## Example prompts

- "Scan shop.example and tell me the three most important problems."
- "Which trackers does shop.example load before cookie consent, and which companies are behind them?"
- "Make a fix plan for my developer from the last scan of shop.example."
- "Does my shop show the lowest price of the last 30 days next to discounts?"
- "Which ArgusOwl checks apply to a shop selling to Austria?"
- "Check the cookie banner and the imprint of shop.example."

## Try it on Glama

On the [Glama listing](https://glama.ai/mcp/servers/argusowl/argusowl-mcp) you can browse the server's tools, check its
quality score and test it online with MCP Inspector before installing.

## Limits

- Up to 10 new scans a day per caller and one new scan a day per site. Saved results (24 hours) do not count.
- A shared daily budget for all MCP scans; when it is used up, `scan_website` says so and saved results stay available.
- A site can opt out with a `Disallow` rule for `ArgusOwlScanner` in its robots.txt.
- Scan results are kept for 90 days.

PDF reports are in the ArgusOwl web app. Monitoring and the "mystery shopper" test of a shop's AI chatbot (only on
domains whose ownership is confirmed) are coming there soon.

## Privacy Policy

Full policy: https://argusowl.com/privacy

What the MCP server processes:

- **Collected**: the site address and the optional country, region, language or check name you pass, and the scan
  result of that site's public pages. The name and version of
  your MCP client software (for example "claude-ai 1.0") and which tool was called, whether it succeeded. A salted
  hash of the caller's IP address, only to count the daily limit. No conversation content, no account data (there is
  no sign-in), not the IP address itself.
- **Use**: to run the scan, return the result, enforce limits and count how the MCP server is used.
- **Storage**: Cloudflare (D1 database and R2 storage in the EU jurisdiction).
- **Retention**: free scan results 90 days; daily limit counters 2 days; tool call log 400 days.
- **Sharing**: no sale or sharing with third parties. Cloudflare processes the data as hosting provider.
- **Contact**: team@argusowl.com

## Support

[Open an issue](https://github.com/argusowl/argusowl-mcp/issues) or write to team@argusowl.com.

## Terms

https://argusowl.com/terms

## License

The stdio bridge in this package is MIT licensed. The hosted scanner is a service of ArgusOwl.
