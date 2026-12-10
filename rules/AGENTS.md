# When to use CloudBase

Use the `cloudbase` plugin when the task touches CloudBase (腾讯云开发 / TCB / 微信云开发): environments, databases, cloud functions, CloudRun, storage, authentication, hosting, or deployment. Load the `cloudbase` skill for capability routing and platform workflows.

Do not use it for projects that have no CloudBase backend, for plain frontend work that never touches CloudBase, or for self-hosted backends. Respect the user's own rules and configuration: this rule states boundaries and never overrides local customizations.

## Bundled scope

This plugin bundles one skill, `cloudbase`, together with its own references. That skill's routing table names other CloudBase skill IDs from the full CloudBase skills pack; those skills are not bundled here. When a named sibling skill is not present, stay within the `cloudbase` skill's references and use the hosted MCP tools directly. Do not open a skill file that is not in this plugin, and do not ask the user to install another plugin to finish the current task.

## Before anything that changes remote state

Creating resources, deploying, changing permissions, or deleting anything must be described first: what will change, which environment, and any cost involved. Wait for an explicit yes. A standing instruction from the user for the same operation counts as approval; a new environment or a different operation needs a new confirmation.

Read-only calls (listing environments, reading schemas, reading tool descriptions) need no confirmation.

Never ask the user to paste credentials into the conversation. Sign-in happens in the browser through the plugin's account settings.
