# AI agent baseline, 17 to 23 December 2026

Recorded 2026-12-24, before robots.txt changed to `ai-train=yes` (Phase 0 of the agent-readiness plan). Source:
Cloudflare GraphQL `httpRequestsAdaptiveGroups` for the zone, 2026-12-17T00:00Z to 2026-12-24T00:00Z, via vpc-config
`scripts/singletenant/cf-ai-agents.sh` (read-only; no IPs kept). Adaptive analytics are sampled, so counts are
estimates. User agents can be spoofed; the verified-bot category is Cloudflare's own check. Re-run the script with the
same window length to compare.

Total requests in the window: **21,095** (every path and status, including scanners).

## Requests by named agent

| Agent | Requests | Cloudflare verified category |
|---|---:|---|
| OpenAI OAI-SearchBot (search) | 669 | Search Engine Crawler |
| Googlebot | 347 | Search Engine Crawler |
| Perplexity PerplexityBot (search) | 339 | not verified |
| Anthropic Claude-User (user fetch) | 159 | AI Assistant |
| Amazon Amazonbot | 133 | AI Crawler |
| Microsoft bingbot | 110 | Search Engine Crawler |
| Meta meta-externalagent | 80 | AI Crawler |
| Apple Applebot | 76 | AI Search |
| OpenAI ChatGPT-User (user fetch) | 48 | AI Assistant |
| OpenAI GPTBot (training) | 32 | AI Crawler |
| Anthropic ClaudeBot (training) | 11 | AI Crawler |
| DuckDuckGo DuckAssistBot | 10 | AI Assistant |
| You.com YouBot | 7 | Search Engine Crawler |
| Huawei PetalBot | 4 | AI Crawler |
| ByteDance Bytespider | 2 | not verified |

Not seen in the window: Google-Extended (a robots.txt token, not a crawler user agent), CCBot, cohere, MistralAI-User.

## Requests to the machine-readable files

"Other" means a user agent the script doesn't name: browser-like, or automated (curl, Python, Go and the like).

| Path | Agent | Requests |
|---|---|---:|
| `/data/vendors.csv` | other (browser-like UA) | 11 |
| `/data/vendors.csv` | other automated | 7 |
| `/data/vendors.json` | other (browser-like UA) | 13 |
| `/data/vendors.json` | other automated | 5 |
| `/llms.txt` | other (browser-like UA) | 6 |
| `/llms.txt` | other automated | 2 |
| `/robots.txt` | other automated | 245 |
| `/robots.txt` | other (browser-like UA) | 150 |
| `/robots.txt` | Googlebot | 85 |
| `/robots.txt` | Perplexity PerplexityBot (search) | 37 |
| `/robots.txt` | OpenAI OAI-SearchBot (search) | 35 |
| `/robots.txt` | Apple Applebot | 8 |
| `/robots.txt` | Anthropic ClaudeBot (training) | 5 |
| `/robots.txt` | DuckDuckGo DuckAssistBot | 5 |
| `/robots.txt` | Microsoft bingbot | 5 |
| `/robots.txt` | Anthropic Claude-User (user fetch) | 4 |
| `/robots.txt` | You.com YouBot | 3 |

`/data/changes.json` didn't exist yet. No named AI agent fetched `llms.txt`, `vendors.json` or `vendors.csv` in the
window; ClaudeBot, Claude-User, OAI-SearchBot and PerplexityBot all read `robots.txt`.

## Cloudflare settings checked (2026-12-24, API, read-only)

| Setting | Value | Contradicts the signal? |
|---|---|---|
| Bot Fight Mode (`fight_mode`) | off | no |
| Block AI bots (`ai_bots_protection`) | disabled | no |
| AI training, search and user crawlers (`ai_training`, `ai_search`, `ai_user`) | disabled (not blocked) | no |
| Managed robots.txt (`is_robots_txt_managed`) | false: the site's own file is served | no |
| Custom WAF rules, rate-limit rules, IP access rules | none | no |
| Security level | medium, browser integrity check on | no (verified bots pass) |
