export interface ScanResult {
  total_files_scanned: number;
  files_with_sdks: number;
  total_instances: number;
  providers: ProviderResult[];
}

export interface ProviderResult {
  name: string;
  file_count: number;
  instance_count: number;
  files: string[];
  instances?: SdkInstance[];
}

export interface SdkInstance {
  file: string;
  line: number;
  column: number;
  has_base_url: boolean;
  current_base_url?: string;
  /**
   * Whether the call sets an `X-API-Key` header, the only place the proxy
   * reads its key from. `null` when the headers come from somewhere the CLI
   * cannot see (a variable, a splat); absent from CLIs before the field.
   */
  has_api_key_header?: boolean | null;
}

export interface StatusResult {
  initialized: boolean;
  status: "active" | "disabled" | "not_initialized";
  api_key?: string;
  proxy_url?: string;
  configuration?: {
    config_file: string;
    last_applied?: string;
    files_managed: number;
    managed_files: string[];
    providers: string[];
    backup_enabled: boolean;
    env_file: string;
    framework?: string;
    exclude_patterns: string[];
    cli_version?: string;
    backups: string[];
  };
}

/**
 * Result of `promptguard scan --json --file/--text` (security threat scan).
 *
 * The CLI prints the API's `/security/scan` answer as sent
 * (promptguard-cli/src/commands/scan.rs, `execute_api_scan`), so these are
 * the API's own camelCase field names, and the answer can carry fields not
 * listed here. CLIs before 3.0.0 re-serialized a fixed set of fields instead.
 */
export interface ThreatDetectionResult {
  blocked: boolean;
  decision: string;
  confidence: number;
  reason: string;
  threatType?: string | null;
  eventId?: string | null;
  processingTimeMs?: number | null;
}

/**
 * Result of `promptguard redact --json`.
 *
 * The CLI prints the API's `/security/redact` answer as sent
 * (promptguard-cli/src/commands/redact.rs): `{ original, redacted,
 * piiFound }` and any newer fields, where `piiFound` is a plain list of PII
 * type names (not entity objects).
 */
export interface RedactResult {
  original: string;
  redacted: string;
  piiFound: string[];
}

export interface ProjectListResult {
  projects: ProjectInfo[];
  active_project?: string;
}

export interface ProjectInfo {
  id: string;
  name: string;
  description?: string;
}

export class CliExecutionError extends Error {
  constructor(
    message: string,
    public readonly code?: number,
    public readonly stderr?: string,
    public readonly stdout?: string,
  ) {
    super(message);
    this.name = "CliExecutionError";
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, CliExecutionError);
    }
  }
}
