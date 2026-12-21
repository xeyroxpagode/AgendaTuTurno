# MVP 1.0 QA runner (PowerShell 5+ compatible).
# Groups EXISTING project commands. It never weakens assertions, never purges
# users, and never mutates commercial data. Structured results per stage.
param(
  [ValidateSet('core', 'e2e', 'full')] [string]$Profile = 'core',
  [string]$OutDir = '.tmp/mvp-final-qa'
)

$ErrorActionPreference = 'Continue'
New-Item -ItemType Directory -Force $OutDir | Out-Null
$results = New-Object System.Collections.ArrayList

# ---- Preflight (read-only) -------------------------------------------------
$branch = (git branch --show-current)
$head = (git rev-parse HEAD)
$dirty = (git status --porcelain).Count

# Guard: QA only. Parse DATABASE_URL host without ever printing the value.
$dbHost = ''
if (Test-Path '.env') {
  foreach ($line in Get-Content '.env') {
    if ($line -match '^\s*DATABASE_URL\s*=') {
      $value = ($line -replace '^\s*DATABASE_URL\s*=', '').Trim()
      if ($value -match '@([^/:]+)') { $dbHost = $Matches[1] }
    }
  }
}
$loopback = ($dbHost -eq '') -or ($dbHost -match '^(127\.0\.0\.1|localhost)$')
$preflight = [ordered]@{
  branch = $branch; head = $head; dirtyPaths = $dirty
  envFile = (Test-Path '.env'); databaseHost = if ($dbHost) { $dbHost } else { '(default loopback)' }
  qaGuard = $loopback
}
if (-not $loopback) {
  @{ preflight = $preflight; stages = @(); verdict = 'REFUSED_NON_QA_DATABASE' } |
    ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 "$OutDir/results.json"
  Write-Host "REFUSED: DATABASE_URL no es loopback. No se ejecuto nada."
  exit 2
}

# ---- Stages ---------------------------------------------------------------
$core = @(
  @{ id = 'lint';          cmd = { pnpm lint } },
  @{ id = 'typecheck-web'; cmd = { pnpm --filter @youngkingz/web typecheck } },
  @{ id = 'typecheck-api'; cmd = { pnpm --filter @youngkingz/api typecheck } },
  @{ id = 'unit-h01';      cmd = { pnpm vitest run tests/h01/unit } },
  @{ id = 'build-web';     cmd = { pnpm --filter @youngkingz/web build } },
  @{ id = 'build-api';     cmd = { pnpm --filter @youngkingz/api build } }
)
$e2e = @(
  @{ id = 'e2e-boundary';     cmd = { pnpm playwright test tests/h01/e2e/boundary.spec.ts --project=desktop-1440 } },
  @{ id = 'e2e-rc1'; cmd = { pnpm playwright test tests/h01/e2e/rc1.spec.ts --project=desktop-1440 } },
  @{ id = 'e2e-public-entry'; cmd = { pnpm playwright test tests/h01/e2e/public-entry.spec.ts --project=desktop-1440 } }
)
$integration = @(
  @{ id = 'integration-h01'; cmd = { pnpm vitest run tests/h01/integration } }
)

$stages = switch ($Profile) {
  'core' { $core }
  'e2e'  { $e2e }
  'full' { $core + $integration + $e2e }
}

foreach ($stage in $stages) {
  $start = Get-Date
  $log = "$OutDir/$($stage.id).log"
  & $stage.cmd 2>&1 | Tee-Object -FilePath $log | Out-Null
  $code = $LASTEXITCODE
  $null = $results.Add([ordered]@{
    id = $stage.id
    exitCode = $code
    status = if ($code -eq 0) { 'PASS' } else { 'FAIL' }
    durationSeconds = [math]::Round(((Get-Date) - $start).TotalSeconds, 1)
    log = $log
  })
  Write-Host ("{0,-18} {1}" -f $stage.id, $(if ($code -eq 0) { 'PASS' } else { "FAIL ($code)" }))
}

$failed = @($results | Where-Object { $_.status -ne 'PASS' }).Count
$verdict = if ($failed -eq 0) { 'PASS' } else { 'FAIL' }
@{
  generatedAt = (Get-Date).ToString('o'); profile = $Profile
  preflight = $preflight; stages = $results; verdict = $verdict
  notExecuted = @(if ($Profile -eq 'core') { 'integration', 'e2e' } elseif ($Profile -eq 'e2e') { 'core', 'integration' })
} | ConvertTo-Json -Depth 6 | Set-Content -Encoding utf8 "$OutDir/results.json"
Write-Host "VERDICT: $verdict ($failed fallidos) -> $OutDir/results.json"
exit $(if ($failed -eq 0) { 0 } else { 1 })
