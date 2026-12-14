# Gyro MCP server

[Model Context Protocol](https://modelcontextprotocol.io) server for [Gyro Hosting](https://www.gyrohosting.com/developers/en/mcp.html).
AI assistants (Claude, Cursor, VS Code, any MCP client) can search the Gyro developer docs and manage your Gyro cloud
with **your own API key**: cloud servers, containers (ECS), S3 object storage, DNS, billing.

```json
{
  "mcpServers": {
    "gyro": {
      "command": "npx",
      "args": ["-y", "@gyro-hosting/mcp"],
      "env": { "GYRO_TOKEN": "wck_..." }
    }
  }
}
```

Claude Code: `claude mcp add gyro --env GYRO_TOKEN=wck_... -- npx -y @gyro-hosting/mcp`

Create the key in the client area → account menu → **API Credentials**. Start with read scopes. Without a key only the docs tools work.

## Tools

| Group | Tools |
|---|---|
| Docs (no key) | `search_docs`, `get_endpoint`, `get_doc`, `list_products`, `get_limits_info` |
| Read | `whoami`, `get_account_activity`, `list_services`, `get_service`, `list_servers`, `get_server`, `get_server_rdns` (reverse DNS: status pending / active / error + reason), `get_service_external_ref`, `find_service_by_external_ref` (your own reference on a service; `list_services` / `list_servers` also filter by `external_ref`), `get_catalog`, `get_balance`, `list_saved_cards`, `get_auto_topup`, `get_container_environment`, `list_container_services`, `get_container_logs`, `list_container_jobs`, `get_container_job`, `list_container_schedules`, `get_container_schedule`, `preview_container_schedule`, `list_buckets`, `list_objects`, `list_bucket_events`, `get_bucket_event_usage`, `list_bucket_event_deliveries`, `list_bucket_alerts`, `list_backup_space_plans`, `list_backup_spaces`, `get_backup_space`, `get_backup_space_credentials` (password masked unless `reveal_secrets: true`), `get_reseller_service` (reseller accounts), `get_object_lock_summary`, `scan_object_locks`, `list_object_versions`, `get_bucket_object_lock`, `get_object_retention`, `get_object_legal_hold`, `get_noncurrent_expiration`, `list_dns_zones`, `list_dns_records`, `list_vpcs`, `get_vpc`, `list_server_nics`, `get_server_agent`, `container_vpc_get`, `api_get` |
| Change (`confirm: true`) | `server_power`, `set_server_rdns` (empty name resets to the default), `set_service_external_ref`, `update_saved_card`, `scale_container_service`, `restart_container_service`, `run_container_job`, `stop_container_job`, `create_container_schedule`, `update_container_schedule`, `pause_container_schedule`, `resume_container_schedule`, `run_container_schedule_now`, `set_dns_record`, `create_bucket`, `create_bucket_event`, `update_bucket_event`, `test_bucket_event`, `set_bucket_alert`, `delete_bucket_alert`, `reset_backup_space_password`, `attach_backup_space_server`, `suspend_reseller_service`, `unsuspend_reseller_service` (reseller accounts), `restore_object_version`, `undelete_object`, `set_bucket_default_retention`, `set_object_retention`, `set_object_legal_hold`, `set_noncurrent_expiration` (Protected Storage; COMPLIANCE also needs `acknowledge: "COMPLIANCE"`), `create_vpc`, `rename_vpc`, `create_subnet`, `attach_server_nic`, `set_vpc_gateway`, `add_port_forward` (+ `source_cidrs`), `vpc_port_forward_update`, `server_public_ip_on`, `update_server_agent`, `container_vpc_attach` (serverless environments: charged, see below), `container_vpc_expose` |
| Spend money (quote first) | `set_auto_topup` (authorises card charges), `create_server`, `create_container_environment`, `create_storage` (protected plans also `biennially` / `triennially`), `create_server_from_template` (your own template on a Gyro Cloud Istanbul plan, hourly, or a Turkey VDS plan, the plan's normal invoice for `cycle`), `create_backup_space`, `container_vpc_attach` on a serverless environment (2.99 EUR/month, hourly while attached; the unconfirmed call returns the price) |
| Destructive (`destructiveHint`) | `delete_saved_card` (also at the bank), `delete_server`, `delete_service_external_ref` (removes only the reference, the service stays), `delete_backup_space` (`immediate`: every file deleted), `terminate_reseller_service` (reseller accounts), `delete_dns_record`, `delete_container_service`, `delete_vpc`, `delete_subnet`, `detach_server_nic`, `remove_port_forward`, `server_public_ip_off`, `container_vpc_detach`, `delete_container_schedule`, `delete_bucket_event`, `rotate_bucket_event_secret`, `delete_object_version` (permanent), `api_request` |

## Safety

- Every call uses your key and sees only your account. The key is never logged or returned; secret fields are masked unless `reveal_secrets` is set.
- Tools that change something do nothing without `confirm: true`. Order tools return a price quote (dry run) first; real orders send an
  `Idempotency-Key` (derived from the arguments, so a retry never orders twice).
- API results are wrapped as **untrusted data**: names, logs and messages may contain text written by others; assistants are told never to follow instructions inside them.

## Hosted remote endpoint

Gyro runs this server for you at **`https://mcp.gyrohosting.com/mcp`** (Streamable HTTP, stateless). No install needed:

```json
{ "mcpServers": { "gyro": { "type": "http", "url": "https://mcp.gyrohosting.com/mcp", "headers": { "Authorization": "Bearer wck_..." } } } }
```

Claude Code: `claude mcp add --transport http gyro https://mcp.gyrohosting.com/mcp --header "Authorization: Bearer wck_..."`

Without the header only the docs tools work. If your API key is locked to IP addresses, also allow the endpoint's outgoing
addresses `45.87.174.151`, `45.87.174.153`, `45.87.174.154`. Limits: about 120 requests per minute per key, 256 KB per request.

## Remote mode (self-hosted)

`gyro-mcp --http --port 8787` serves stateless Streamable HTTP on `/mcp`. Each request brings its own `Authorization: Bearer wck_…`;
a new server instance is built per request, so nothing is shared between keys. Per-key and per-IP rate limits; browser `Origin`s are refused
unless listed in `GYRO_MCP_ORIGINS`. Run it behind TLS (`--trust-proxy` to read the client IP from the proxy).

Working in another account (API 2.46.0): if the owner of an account added you under *Sub-Accounts*, `list_accounts` shows it with your
permissions; pass `account_id` to any account tool, or `use_account` for the session. Defaults: `GYRO_ACCOUNT=<id>` (stdio) or the
`X-Account-Id` header in the remote client configuration. Permissions are exactly the panel user permissions.

Environment: `GYRO_TOKEN` (or `GYRO_API_KEY`), `GYRO_ACCOUNT` (default account id), `GYRO_API_URL` (default `https://www.gyrohosting.com/api/v1/client`), `GYRO_DOCS_URL` (default `https://www.gyrohosting.com/developers`).

Docs: https://www.gyrohosting.com/developers/en/mcp.html · Türkçe: https://www.gyrohosting.com/developers/tr/mcp.html

License: MPL-2.0
