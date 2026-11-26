# YoungKingZ Cloud Free — crea/configura los servicios de staging en Render por API.
# Idempotente: si el servicio existe, solo actualiza variables de entorno.
# Los secretos se leen de archivos temporales; nunca se imprimen ni se versionan.
$ErrorActionPreference = "Stop"

$tmp = Join-Path $env:TEMP "opencode"
$token = (Get-Content -LiteralPath (Join-Path $tmp "render-token.txt") -Raw).Trim()
$keys = Get-Content -LiteralPath (Join-Path $tmp "supabase-staging-keys.json") -Raw | ConvertFrom-Json
$dbPassword = (Get-Content -LiteralPath (Join-Path $tmp "supabase-staging-db-password.txt") -Raw).Trim()

$anonKey = ($keys | Where-Object { $_.name -eq "anon" -and $_.type -eq "legacy" }).api_key
$serviceKey = ($keys | Where-Object { $_.name -eq "service_role" -and $_.type -eq "legacy" }).api_key
if (-not $anonKey -or -not $serviceKey) { throw "Faltan API keys de Supabase en el archivo temporal" }

function Get-OrCreateSecret([string] $name) {
  $path = Join-Path $tmp "cloud-$name.txt"
  if (Test-Path -LiteralPath $path) { return (Get-Content -LiteralPath $path -Raw).Trim() }
  $value = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 48 | ForEach-Object { [char] $_ })
  [System.IO.File]::WriteAllText($path, $value)
  return $value
}

$guestKey = Get-OrCreateSecret "booking-guest-key"
$quoteSecret = Get-OrCreateSecret "booking-quote-secret"

$supabaseUrl = "https://ftgjwyfnpnpkhonienwk.supabase.co"
$encodedPassword = [System.Uri]::EscapeDataString($dbPassword)
# Render Free no tiene salida IPv6; el host directo `db.*` solo publica AAAA.
# El pooler regional publica A, así que el runtime usa modo transacción (6543).
$databaseUrl = "postgresql://postgres.ftgjwyfnpnpkhonienwk:$encodedPassword@aws-0-us-east-1.pooler.supabase.com:6543/postgres?sslmode=require"
$webOrigin = "https://agendatuturno.qd.je"
$renderWebOrigin = "https://youngkingz-web-staging.onrender.com"
$apiOrigin = "https://youngkingz-api-staging.onrender.com"

$services = @(
  @{
    name  = "youngkingz-api-staging"
    build = "pnpm install --frozen-lockfile --prod=false && pnpm --filter @youngkingz/api build"
    start = "pnpm --filter @youngkingz/api start"
    env   = @(
      @{ key = "NODE_ENV"; value = "production" }
      @{ key = "DATABASE_URL"; value = $databaseUrl }
      @{ key = "SUPABASE_URL"; value = $supabaseUrl }
      @{ key = "SUPABASE_SERVICE_ROLE_KEY"; value = $serviceKey }
      @{ key = "WEB_ORIGIN"; value = $webOrigin }
      @{ key = "CORS_ALLOWLIST"; value = "$webOrigin,$renderWebOrigin,http://localhost:3100" }
      @{ key = "BOOKING_GUEST_KEY_V1"; value = $guestKey }
      @{ key = "BOOKING_QUOTE_SECRET"; value = $quoteSecret }
      @{ key = "BOOKING_RECOVERY_DELIVERY_CHANNEL"; value = "ENVELOPE" }
      @{ key = "ENABLE_CLIENT_BOOKING"; value = "true" }
    )
  },
  @{
    name  = "youngkingz-web-staging"
    build = "pnpm install --frozen-lockfile --prod=false && pnpm --filter @youngkingz/web build"
    start = "pnpm --filter @youngkingz/web start"
    env   = @(
      @{ key = "NODE_ENV"; value = "production" }
      @{ key = "NEXT_PUBLIC_SUPABASE_URL"; value = $supabaseUrl }
      @{ key = "NEXT_PUBLIC_SUPABASE_ANON_KEY"; value = $anonKey }
      @{ key = "NEXT_PUBLIC_API_URL"; value = $apiOrigin }
    )
  }
)

$headers = @{
  Authorization = "Bearer $token"
  Accept        = "application/json"
  "Content-Type" = "application/json"
}
$owners = Invoke-RestMethod -Uri "https://api.render.com/v1/owners" -Headers $headers -TimeoutSec 30
$ownerId = $owners[0].owner.id
$existing = Invoke-RestMethod -Uri "https://api.render.com/v1/services?limit=100" -Headers $headers -TimeoutSec 30
$byName = @{}
foreach ($item in $existing) { $byName[$item.service.name] = $item.service }

foreach ($def in $services) {
  $service = $byName[$def.name]
  if (-not $service) {
    $body = @{
      type       = "web_service"
      name       = $def.name
      ownerId    = $ownerId
      repo       = "https://github.com/xeyroxpagode/YoungKingzBarber"
      branch     = "cloud/free-deployment"
      rootDir    = "."
      autoDeploy = "no"
      serviceDetails = @{
        runtime            = "node"
        env                = "node"
        plan               = "free"
        region             = "oregon"
        numInstances       = 1
        healthCheckPath    = "/health"
        envSpecificDetails = @{ buildCommand = $def.build; startCommand = $def.start }
      }
    } | ConvertTo-Json -Depth 12
    $service = (Invoke-RestMethod -Method Post -Uri "https://api.render.com/v1/services" -Headers $headers -Body $body -TimeoutSec 60).service
    "created=$($def.name)"
  }
  $envBody = $def.env | ConvertTo-Json -Depth 6
  Invoke-RestMethod -Method Put -Uri "https://api.render.com/v1/services/$($service.id)/env-vars" -Headers $headers -Body $envBody -TimeoutSec 60 | Out-Null
  $url = $service.serviceDetails.url
  "configured=$($def.name) id=$($service.id) url=$url"
}
