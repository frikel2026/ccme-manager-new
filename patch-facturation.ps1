# patch-facturation.ps1 - CCME Premium
# Corrige les couleurs hardcodees mode sombre dans les fichiers facturation.

$ErrorActionPreference = "Stop"
$ProjectRoot = $PSScriptRoot

Write-Host ""
Write-Host "CCME - Patch theme facturation" -ForegroundColor Yellow
Write-Host "Projet : $ProjectRoot" -ForegroundColor Gray
Write-Host ""

$patterns = @(
  "app\admin\facturation",
  "app\(dashboard)\erp\facturation",
  "app\(dashboard)\facturation",
  "app\(public)\facturation",
  "src\components\missions",
  "src\components\facturation",
  "components\facturation"
)

$files = Get-ChildItem -Path $ProjectRoot -Recurse -Include "*.tsx", "*.ts" |
  Where-Object {
    $p = $_.FullName
    ($patterns | Where-Object { $p -like "*$_*" }).Count -gt 0 -and
    $p -notmatch "node_modules|\.next|\.backup|facturation-theme-fix"
  }

$replacements = @(
  @{ From = 'className="bg-[#0f1923] text-white'; To = 'className="bg-muted text-foreground' },
  @{ From = 'className="bg-[#0f1923] text-white text-xs uppercase"'; To = 'className="bg-muted/80 text-muted-foreground text-xs uppercase border-b border-border"' },
  @{ From = 'bg-[#0f1923]'; To = 'bg-muted dark:bg-[#0f1923]' },
  @{ From = 'bg-[#0d1520]'; To = 'bg-muted dark:bg-[#0d1520]' },
  @{ From = 'bg-[#0a1018]'; To = 'bg-background' },
  @{ From = 'text-[#0d1520]'; To = 'text-primary' },
  @{ From = 'text-[#8fa3bf]'; To = 'text-muted-foreground' },
  @{ From = 'text-[#6b7f9e]'; To = 'text-muted-foreground' },
  @{ From = 'text-[#b8c5d9]'; To = 'text-foreground' },
  @{ From = 'text-[#c9a84c]'; To = 'text-accent' },
  @{ From = 'border-[#1e2d42]'; To = 'border-border' },
  @{ From = 'hover:bg-[#152033]'; To = 'hover:bg-muted/50' },
  @{ From = 'hover:border-[#c9a84c]'; To = 'hover:border-accent' },
  @{ From = 'border-[#c9a84c]'; To = 'border-accent' },
  @{ From = 'bg-[#c9a84c]'; To = 'bg-accent' },
  @{ From = '"text-white font-semibold'; To = '"text-foreground font-semibold' },
  @{ From = 'className="bg-slate-900 text-white'; To = 'className="bg-muted text-foreground' },
  @{ From = 'className="bg-gray-900 text-white'; To = 'className="bg-muted text-foreground' },
  @{ From = 'className="bg-zinc-900 text-white'; To = 'className="bg-muted text-foreground' }
)

$patched = 0
$skipped = 0

foreach ($file in $files) {
  $content = [System.IO.File]::ReadAllText($file.FullName)
  $original = $content
  $filePatches = 0

  foreach ($r in $replacements) {
    if ($content.Contains($r.From)) {
      $content = $content.Replace($r.From, $r.To)
      $filePatches++
    }
  }

  if ($content -ne $original) {
    Copy-Item -Path $file.FullName -Destination ($file.FullName + ".backup") -Force
    [System.IO.File]::WriteAllText($file.FullName, $content)
    $rel = $file.FullName.Replace($ProjectRoot, "")
    Write-Host ("  OK  " + $rel + " - " + $filePatches + " remplacements") -ForegroundColor Green
    $patched++
  } else {
    $skipped++
  }
}

Write-Host ""
if ($patched -eq 0) {
  Write-Host "Aucun fichier modifie - theme deja conforme ou patterns absents." -ForegroundColor Cyan
} else {
  Write-Host ($patched.ToString() + " fichier(s) patche(s). Sauvegardes : *.backup") -ForegroundColor Green
}
Write-Host ("Fichiers scannes : " + $files.Count) -ForegroundColor Gray
Write-Host ""
