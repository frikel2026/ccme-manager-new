# Test POST /api/documents/generate + GET download
# Lit les variables depuis .env.local à la racine du projet

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

function Get-EnvValue([string]$Key) {
  if (Test-Path ".env.local") {
    Get-Content ".env.local" | ForEach-Object {
      if ($_ -match "^\s*$Key\s*=\s*(.+)\s*$") { return $Matches[1].Trim('"') }
    }
  }
  return $env:$Key
}

$SUPABASE_URL = Get-EnvValue "NEXT_PUBLIC_SUPABASE_URL"
$ANON_KEY = Get-EnvValue "NEXT_PUBLIC_SUPABASE_ANON_KEY"
$EMAIL = Get-EnvValue "E2E_USER_EMAIL"
$PASSWORD = Get-EnvValue "E2E_USER_PASSWORD"
$APP_URL = Get-EnvValue "NEXT_PUBLIC_APP_URL"
if (-not $APP_URL) { $APP_URL = "http://localhost:3000" }

if (-not $SUPABASE_URL -or -not $ANON_KEY) {
  Write-Host "NEXT_PUBLIC_SUPABASE_URL / ANON_KEY manquants dans .env.local" -ForegroundColor Red
  exit 1
}
if (-not $EMAIL -or -not $PASSWORD) {
  Write-Host "Ajoutez E2E_USER_EMAIL et E2E_USER_PASSWORD dans .env.local" -ForegroundColor Red
  exit 1
}

Write-Host "Auth Supabase ($EMAIL)..." -ForegroundColor Cyan
$auth = Invoke-RestMethod -Method Post `
  -Uri "$SUPABASE_URL/auth/v1/token?grant_type=password" `
  -Headers @{ apikey = $ANON_KEY; "Content-Type" = "application/json" } `
  -Body (@{ email = $EMAIL; password = $PASSWORD } | ConvertTo-Json)

$TOKEN = $auth.access_token

Write-Host "Liste des modèles..." -ForegroundColor Cyan
$templates = Invoke-RestMethod -Method Get `
  -Uri "$SUPABASE_URL/rest/v1/document_templates_list?select=id,slug,title&limit=1" `
  -Headers @{ apikey = $ANON_KEY; Authorization = "Bearer $TOKEN" }

if (-not $templates -or $templates.Count -eq 0) {
  Write-Host "Aucun modèle — exécutez supabase/001_document_templates_schema.sql (seed)" -ForegroundColor Red
  exit 1
}

$templateId = $templates[0].id
Write-Host "Modèle: $($templates[0].slug) ($templateId)" -ForegroundColor Gray

$body = @{
  templateId = $templateId
  variables = @{
    denomination_sociale = "TEST SCRIPT SARL"
    siege_social = "Tanger, Maroc"
    capital_social = "100 000 MAD"
    gerant_nom = "Benali"
    gerant_prenom = "Karim"
  }
  dossierRef = "CCME-TEST-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
  legalForm = "SARL"
} | ConvertTo-Json -Depth 5

Write-Host "POST $APP_URL/api/documents/generate ..." -ForegroundColor Cyan
$gen = Invoke-RestMethod -Method Post `
  -Uri "$APP_URL/api/documents/generate" `
  -Headers @{
    Authorization = "Bearer $TOKEN"
    "Content-Type" = "application/json"
  } `
  -Body $body

Write-Host "Génération OK: $($gen.generatedDocumentId)" -ForegroundColor Green
$gen | ConvertTo-Json

$outPath = Join-Path $Root "tmp-test-download.docx"
Write-Host "GET download -> $outPath" -ForegroundColor Cyan
Invoke-WebRequest -Method Get `
  -Uri "$APP_URL/api/documents/download?id=$($gen.generatedDocumentId)" `
  -Headers @{ Authorization = "Bearer $TOKEN" } `
  -OutFile $outPath

Write-Host "Fichier téléchargé: $outPath ($((Get-Item $outPath).Length) octets)" -ForegroundColor Green
