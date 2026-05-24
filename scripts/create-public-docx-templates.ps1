# Creates minimal valid DOCX placeholders in public/templates/

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$OutDir = Join-Path $Root "public\templates"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

function New-MinimalDocx {
  param(
    [string]$OutputPath,
    [string]$Title,
    [string[]]$Placeholders = @("denomination_sociale", "siege_social")
  )

  $tempDir = Join-Path $env:TEMP ("ccme-docx-" + [Guid]::NewGuid().ToString())
  New-Item -ItemType Directory -Force -Path $tempDir | Out-Null
  New-Item -ItemType Directory -Force -Path (Join-Path $tempDir "_rels") | Out-Null
  New-Item -ItemType Directory -Force -Path (Join-Path $tempDir "word\_rels") | Out-Null

  $parts = @()
  foreach ($p in $Placeholders) {
    $parts += "{{" + $p + "}}"
  }
  $body = $parts -join " | "

  $contentTypes = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>
'@
  Set-Content -LiteralPath (Join-Path $tempDir "[Content_Types].xml") -Value $contentTypes -Encoding UTF8

  $rels = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>
'@
  Set-Content -LiteralPath (Join-Path $tempDir "_rels\.rels") -Value $rels -Encoding UTF8

  $docRels = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>
'@
  Set-Content -LiteralPath (Join-Path $tempDir "word\_rels\document.xml.rels") -Value $docRels -Encoding UTF8

  $safeTitle = [System.Security.SecurityElement]::Escape($Title)
  $safeBody = [System.Security.SecurityElement]::Escape($body)
  $document = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:t>$safeTitle</w:t></w:r></w:p>
    <w:p><w:r><w:t>$safeBody</w:t></w:r></w:p>
    <w:p><w:r><w:t>CCME Manager placeholder - replace with cabinet template.</w:t></w:r></w:p>
  </w:body>
</w:document>
"@
  Set-Content -LiteralPath (Join-Path $tempDir "word\document.xml") -Value $document -Encoding UTF8

  $zipPath = $OutputPath + ".zip"
  if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
  if (Test-Path $OutputPath) { Remove-Item $OutputPath -Force }
  Compress-Archive -Path (Join-Path $tempDir "*") -DestinationPath $zipPath -Force
  Move-Item -LiteralPath $zipPath -Destination $OutputPath -Force
  Remove-Item $tempDir -Recurse -Force
}

$templates = @(
  @{ File = "procuration.docx"; Title = "Procuration speciale"; Vars = @("mandant", "mandataire", "denomination_sociale") },
  @{ File = "domiciliation.docx"; Title = "Domiciliation"; Vars = @("denomination_sociale", "siege_social", "objet_social") },
  @{ File = "bail.docx"; Title = "Contrat de bail commercial"; Vars = @("bailleur", "preneur", "loyer_mensuel") },
  @{ File = "aac050b.docx"; Title = "Formulaire DGI AAC 050b"; Vars = @("denomination_sociale", "gerant_nom", "gerant_cin") },
  @{ File = "adm050.docx"; Title = "Formulaire DGI ADM 050"; Vars = @("denomination_sociale", "siege_social", "capital_social") },
  @{ File = "adhesion.docx"; Title = "Demande adhesion"; Vars = @("denomination_sociale", "gerant_nom", "gerant_prenom") }
)

foreach ($t in $templates) {
  $out = Join-Path $OutDir $t.File
  New-MinimalDocx -OutputPath $out -Title $t.Title -Placeholders $t.Vars
  Write-Host "Created: $out"
}

Write-Host "Done."
