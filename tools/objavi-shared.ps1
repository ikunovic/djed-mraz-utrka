# Objava s osobnog repoa (Digital-brain-rbk) u Robokacijin dijeljeni repo Robokacija/rbkBrainShared,
# mapa projekti/djed-mraz-utrka. Više nego javni repo: uključuje mod saonica (lfs-mod/) i POSTAVI-LAPTOP.md.
# Nikad: lozinke, ključ, rezultati djece (data/), node_modules.
#   powershell -ExecutionPolicy Bypass -File tools\objavi-shared.ps1 -Poruka "Što je novo"
#   -Proba : samo pripremi i pokaži razlike
param(
  [string]$Poruka = "Djed Mraz utrka: osvježenje s Ivanovog repoa",
  [string]$Shared = (Join-Path (Split-Path (Split-Path (Split-Path (Split-Path $PSScriptRoot)))) "rbkBrainShared"),
  [switch]$Proba
)
$ErrorActionPreference = 'Stop'
$src = Split-Path $PSScriptRoot
if (-not (Test-Path (Join-Path $Shared '.git'))) { git clone -q https://github.com/Robokacija/rbkBrainShared.git $Shared }
git -C $Shared pull -q --ff-only
$dst = Join-Path $Shared 'projekti\djed-mraz-utrka'

# 1) zamijeni mapu igre praćenim datotekama iz osobnog repoa (+ snimke saonica)
if (Test-Path $dst) { Remove-Item -LiteralPath $dst -Recurse -Force }
foreach ($f in (git -C $src ls-files)) {
  $from = Join-Path $src $f; if (-not (Test-Path -LiteralPath $from)) { continue }
  $to = Join-Path $dst $f; New-Item -ItemType Directory -Force (Split-Path $to) | Out-Null
  Copy-Item -LiteralPath $from -Destination $to -Force
}
$sn = Join-Path $src 'model\upload\snimke'
if (Test-Path $sn) { New-Item -ItemType Directory -Force (Join-Path $dst 'model\upload\snimke') | Out-Null; Copy-Item "$sn\*.jpg" (Join-Path $dst 'model\upload\snimke') -Force }

# 2) hash ključa ne ide u dijeljeni repo (pravilo: nikakvi ključevi); pravi je na stagingu
$utf8 = New-Object System.Text.UTF8Encoding($false)
$api = Join-Path $dst 'web\ericsson\api.php'
if (Test-Path $api) { $t = [IO.File]::ReadAllText($api); [IO.File]::WriteAllText($api, ($t -replace "(const KEY_SHA256 = ')[0-9a-f]{64}(')", '${1}ZAMIJENI_SHA256_KLJUCA$2'), $utf8) }
$gi = Join-Path $dst '.gitignore'
$t = ([IO.File]::ReadAllLines($gi) | Where-Object { $_ -notmatch '^(model/upload/)?snimke/?$' }) -join "`n"
[IO.File]::WriteAllText($gi, $t + "`n", $utf8)

# 3) sigurnosna provjera
$bad = @()
if (Get-ChildItem -LiteralPath $dst -Recurse -File -Filter 'lokalno-*' -ErrorAction SilentlyContinue) { $bad += 'lokalno-* datoteka' }
if (Test-Path (Join-Path $dst 'data')) { $bad += 'mapa data/ (rezultati djece)' }
$txt = Get-ChildItem -LiteralPath $dst -Recurse -File -Include *.md,*.mjs,*.js,*.json,*.html,*.php,*.bat,*.ps1,*.txt,*.py |
  Where-Object { $_.Name -ne 'package-lock.json' }
$hits = $txt | Select-String -Pattern '[A-Za-z0-9._%+-]+@(gmail|yahoo|hotmail|outlook)\.[a-z]+', '\b[0-9a-f]{64}\b', 'BEGIN [A-Z ]*PRIVATE KEY', 'ghp_[A-Za-z0-9]{20,}' -AllMatches
if ($hits) { $bad += ($hits | ForEach-Object { "$($_.Path.Substring($dst.Length+1)):$($_.LineNumber)" }) }
if ($bad) { Write-Host "STOP, ništa nije objavljeno. Provjeri:" -ForegroundColor Red; $bad | ForEach-Object { "  $_" }; exit 1 }

# 4) commit + push na main (pravilo rbkBrainShared)
git -C $Shared add -A projekti/djed-mraz-utrka
$changes = git -C $Shared status --short projekti/djed-mraz-utrka
if (-not $changes) { Write-Host 'Nema promjena.'; exit 0 }
"$(@($changes).Count) promjena"
if ($Proba) { Write-Host "Proba: ništa nije objavljeno." -ForegroundColor Yellow; exit 0 }
$id = gh api user --jq .id
git -C $Shared -c user.name="ikunovic" -c user.email="$id+ikunovic@users.noreply.github.com" commit -q -m $Poruka
git -C $Shared push -q origin main
Write-Host "Objavljeno: https://github.com/Robokacija/rbkBrainShared/tree/main/projekti/djed-mraz-utrka" -ForegroundColor Green
Write-Host "Ne zaboravi: LOG.md i STATUS.md u rbkBrainShared." -ForegroundColor Yellow
