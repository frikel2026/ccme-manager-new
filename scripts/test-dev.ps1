# CCME Manager — tests manuels en développement
# Usage: .\scripts\test-dev.ps1 [-SkipE2E]

param(
  [switch]$SkipE2E
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "`n=== 1. Build Next.js ===" -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n=== 2. Tests unitaires Jest (template-manager) ===" -ForegroundColor Cyan
npm run test:unit
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

if (-not $SkipE2E) {
  Write-Host "`n=== 3. Tests E2E Playwright ===" -ForegroundColor Cyan
  Write-Host "Prérequis: .env.local + E2E_USER_EMAIL / E2E_USER_PASSWORD" -ForegroundColor Yellow
  npm run test:e2e
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} else {
  Write-Host "`n=== 3. E2E ignoré (-SkipE2E) ===" -ForegroundColor Yellow
}

Write-Host "`n=== 4. Test API (si .env.local configuré) ===" -ForegroundColor Cyan
if (Test-Path ".env.local") {
  & "$PSScriptRoot\test-api-generate.ps1"
} else {
  Write-Host "Copiez .env.example vers .env.local pour tester l'API." -ForegroundColor Yellow
}

Write-Host "`n=== Terminé ===" -ForegroundColor Green
