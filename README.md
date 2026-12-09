# Tencent CloudBase for Antigravity

Build, deploy, and manage CloudBase web apps, mini programs, databases, cloud functions, and storage from Antigravity. The plugin connects to the hosted CloudBase MCP server and bundles three skills that explain how to sequence the tools for common tasks.

## Requirements

- Antigravity App or Antigravity CLI.
- A Tencent Cloud account with at least one CloudBase environment.
- No API key, no local server, and no Node.js installation. Sign-in opens in your browser.

## Setup

1. Install from **Customizations → Marketplace** in the Antigravity App, or run `agy plugin install https://github.com/TencentCloudBase/cloudbase-antigravity-plugin`.
2. The plugin is enabled after installation. When its MCP server connects, complete the Tencent Cloud sign-in in your browser and choose the environment to work with.
3. In the CLI, open `/plugin`, expand **cloudbase** under **Installed**, and choose **Sign in** if the connection is not active yet.
4. Ask: "List my CloudBase environments and show which one this project is using."

Credentials stay in Antigravity's account settings. Never paste an API key into the conversation.

## Try it

- List my CloudBase environments and show which one this project is using.
- Explain whether this project should use CloudBase NoSQL or PostgreSQL, and why.
- Build a minimal web app with a database-backed Todo list, then show me how to preview it.

## Costs and approvals

Read-only calls (listing environments, reading schemas, checking tool descriptions) are free and need no confirmation.

Before any step that creates resources, deploys, changes permissions, or deletes anything, the agent shows which environment is affected, what will change, and the cost involved, then waits for your explicit yes. A change of environment or operation needs a fresh confirmation. Nothing is auto-approved in the background. The plugin ships no hooks and no telemetry.

## Troubleshooting

- **Sign-in did not complete**: open the plugin's **Accounts** tab, sign out, then sign in again in the browser.
- **No environment selected**: the agent will ask which environment to use; pick one from the list it shows.
- **A tool is missing**: connection may still be establishing. Reconnect the MCP server from the plugin detail page.
- **Permission or quota errors**: the message from the server states the cause; check the environment's permissions and plan in the Tencent Cloud console.

## Data and privacy

All plugin tools call `https://tcb-api.cloud.tencent.com/mcp/v1` over HTTPS. After browser OAuth sign-in, calls run as your Tencent Cloud account and use its account identifier (UIN), the environment ID you select, and the arguments of the tool you asked for. Prompts, reasoning, and tool outputs are not sent anywhere except as the arguments of the tool you explicitly invoked.

The plugin contains no hooks, no telemetry, and no background upload. It does not install binaries, override your local rules, or approve tool calls on your behalf. Credentials are kept by Antigravity and are never stored in this repository.

## Disconnect and uninstall

- **Disconnect**: open the plugin detail page → **Accounts** → **Sign out**. This stops the MCP server from using your account.
- **Uninstall (App)**: **Customizations → Installed** → **⋮** next to CloudBase → **Uninstall**.
- **Uninstall (CLI)**: `agy plugin uninstall cloudbase`.
- To revoke the OAuth client registered for your account, remove the Antigravity entry in your Tencent Cloud account's authorized applications.

## Support

- Email: bookerzhao@tencent.com
- Tool issues: https://github.com/TencentCloudBase/CloudBase-AI-ToolKit/issues
- Product issues: https://cnb.cool/tencent/cloud/cloudbase/community/-/issues
- Console tickets: https://console.cloud.tencent.com/workorder

## License

MIT. See [LICENSE](LICENSE).
