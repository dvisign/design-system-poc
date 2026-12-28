# Session-only MCP config. Keep the user's Figma OAuth profile intact.
$server = (Join-Path $PSScriptRoot 'server.mjs').Replace('\','/').Replace("'", "''")
$settings = "mcp_servers.relay={command='node',args=['$server']}"
codex -C $PSScriptRoot -c $settings @args
