# Backup lógico gratuito del proyecto Supabase de staging.
# Requiere: supabase CLI autenticada y los archivos temporales con credenciales.
param([string] $OutRoot = "artifacts/cloud/backups")

$ErrorActionPreference = "Stop"
$tmp = Join-Path $env:TEMP "opencode"
$password = (Get-Content -LiteralPath (Join-Path $tmp "supabase-staging-db-password.txt") -Raw).Trim()
$encoded = [System.Uri]::EscapeDataString($password)
$url = "postgresql://postgres:$encoded@db.ftgjwyfnpnpkhonienwk.supabase.co:5432/postgres?sslmode=require"
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$dir = Join-Path $OutRoot $stamp
New-Item -ItemType Directory -Force -Path $dir | Out-Null

supabase db dump --db-url $url -f (Join-Path $dir "schema.sql")
supabase db dump --db-url $url --data-only -f (Join-Path $dir "data.sql")

$files = @("schema.sql", "data.sql") | ForEach-Object {
  $path = Join-Path $dir $_
  [pscustomobject]@{
    name = $_
    bytes = (Get-Item -LiteralPath $path).Length
    sha256 = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
  }
}
$manifest = [pscustomobject]@{
  createdAt = (Get-Date).ToUniversalTime().ToString("o")
  projectRef = "ftgjwyfnpnpkhonienwk"
  kind = "logical-dump"
  files = $files
}
$manifest | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $dir "manifest.json")
"backup=$dir"
