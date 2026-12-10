# Tencent CloudBase for Antigravity

Build, deploy, and manage CloudBase web apps, mini programs, databases, cloud functions, and storage from Antigravity. The plugin connects to the hosted CloudBase MCP server and bundles one skill that explains how to sequence the tools for common tasks.

## Requirements

- Antigravity App or Antigravity CLI.
- A Tencent Cloud account with at least one CloudBase environment.
- No API key, no local server, and no Node.js installation are needed to install this plugin. Sign-in opens in your browser. Workflows that generate or run a local web project may need Node.js; the agent tells you before it runs anything that requires it.

## Setup

1. Install from **Customizations → Marketplace** in the Antigravity App, or run `agy plugin install https://github.com/TencentCloudBase/cloudbase-antigravity-plugin`.
2. The plugin is enabled after installation. When its MCP server connects, complete the Tencent Cloud sign-in in your browser and choose the environment to work with.
3. In the CLI, open `/plugin`, expand **cloudbase** under **Installed**, and choose **Sign in** if the connection is not active yet.
4. Ask: "List my CloudBase environments and show which one this project is using."

Credentials stay in Antigravity's account settings. Never paste an API key into the conversation.

## Included tools

The bundled skill guides you through the hosted MCP tools in these areas, all through browser sign-in:

- Environments: list and inspect the environments available to your account.
- Databases: NoSQL document databases and PostgreSQL, including schema and security-rule work.
- Cloud functions and CloudRun: serverless functions and container-based services.
- Hosting and storage: static site hosting, preview links, and file storage.
- Authentication: login providers and access configuration for web apps and mini programs.
- Deployment and diagnostics: deploying web apps and mini programs, reading logs, and checking resource state.

This plugin bundles one skill. Its routing table mentions skill IDs from the wider CloudBase skills pack; those skills are not included. Work stays within the bundled skill's references and the hosted MCP tools.

Read-only inspection is always available; anything that creates, changes, or deletes resources follows the confirmation rules below.

## Try it

- List my CloudBase environments and show which one this project is using.
- Explain whether this project should use CloudBase NoSQL or PostgreSQL, and why.
- Which CloudBase capabilities should I enable for a web app with login and a database?

## Costs and approvals

Read-only calls (listing environments, reading schemas, checking tool descriptions) are free and need no confirmation.

Before any step that creates resources, deploys, changes permissions, or deletes anything, the agent shows which environment is affected, what will change, and the cost involved, then waits for your explicit yes. A change of environment or operation needs a fresh confirmation. Nothing is auto-approved in the background. The plugin ships no hooks and no telemetry.

## Validation

Run `agy plugin validate --strict .` from the repository root to check the manifest, the bundled skill, the rule and the MCP configuration. Run `node scripts/build-from-monorepo.mjs --check` to verify that the bundled skill matches its source.

## Troubleshooting

- **Sign-in did not complete**: open the plugin's **Accounts** tab, sign out, then sign in again in the browser.
- **401 / Unauthorized**: the sign-in has not completed or the session has expired. Sign in again from **Accounts** and reconnect the MCP server from the plugin detail page.
- **Logged in but no environments visible**: the account may be on the other CloudBase site. This plugin connects to the domestic endpoint; check which site owns your environments in the Tencent Cloud console before choosing an environment.
- **"No MCP servers configured." from `agy mcp list`**: that command lists MCP servers added separately, not the one bundled with the plugin. The plugin's server appears in the **MCP** tab on its detail page, and `agy plugin list --json` shows it under **mcpServers**. An empty list here is expected; sign in or reconnect only when a tool is actually unavailable.
- **Install from GitHub failed (clone failed / 404)**: check that the repository URL is reachable and public from your network. You can also install from a downloaded folder or `.zip` with `agy plugin install <path>`.
- **No environment selected**: the agent will ask which environment to use; pick one from the list it shows.
- **A tool is missing**: connection may still be establishing. Reconnect the MCP server from the plugin detail page.
- **Permission or quota errors**: the message from the server states the cause; check the environment's permissions and plan in the Tencent Cloud console.

## Data and privacy

All plugin tools call `https://tcb-api.cloud.tencent.com/mcp/v1` over HTTPS. After browser OAuth sign-in, calls run as your Tencent Cloud account and use its account identifier (UIN), the environment ID you select, and the arguments of the tool you asked for. Prompts, reasoning, and tool outputs are not sent anywhere except as the arguments of the tool you explicitly invoked.

The OAuth client for this connection is registered dynamically by Antigravity (open Dynamic Client Registration); no client secret is stored in this repository. To revoke its access, remove the Antigravity entry from your Tencent Cloud account's authorized applications list in the console.

The plugin contains no hooks, no telemetry, and no background upload. It does not install binaries, override your local rules, or approve tool calls on your behalf. Credentials are kept by Antigravity and are never stored in this repository.

## Disconnect and uninstall

- **Disconnect**: open the plugin detail page → **Accounts** → **Sign out**. This stops the MCP server from using your account.
- **Revoke the OAuth client**: Tencent Cloud console → **Access Management (CAM)** → **Authorized applications** → remove the Antigravity entry.
- **Uninstall (App)**: **Customizations → Installed** → **⋮** next to CloudBase → **Uninstall**.
- **Uninstall (CLI)**: `agy plugin uninstall cloudbase`.

## Support

- Email: bookerzhao@tencent.com
- Tool issues: https://github.com/TencentCloudBase/CloudBase-AI-ToolKit/issues
- Product issues: https://cnb.cool/tencent/cloud/cloudbase/community/-/issues
- Console tickets: https://console.cloud.tencent.com/workorder

## License

MIT. See [LICENSE](LICENSE).
