# Objava s osobnog (privatnog) repoa na javni repo ikunovic/djed-mraz-utrka.
# Kopira samo datoteke koje git prati (+ snimke saonica), skriva tajne, provjeri da nema lozinki/e-mailova, commit + push.
#   powershell -ExecutionPolicy Bypass -File tools\objavi-javno.ps1 -Poruka "Što je novo"
#   -Proba  : samo pripremi i pokaži razlike, bez commita i pusha
param(
  [string]$Poruka = "Osvježenje s osobnog repoa",
  [string]$Javni = (Join-Path (Split-Path (Split-Path (Split-Path (Split-Path $PSScriptRoot)))) "djed-mraz-utrka-javni"),
  [switch]$Proba
)
$ErrorActionPreference = 'Stop'
$src = Split-Path $PSScriptRoot
$url = 'https://github.com/ikunovic/djed-mraz-utrka.git'

if (-not (Test-Path (Join-Path $Javni '.git'))) { git clone -q $url $Javni }
git -C $Javni pull -q --ff-only

# 1) obriši sve u javnoj kopiji osim .git, pa kopiraj praćene datoteke iz osobnog repoa
Get-ChildItem -LiteralPath $Javni -Force | Where-Object { $_.Name -ne '.git' } | Remove-Item -Recurse -Force
$files = git -C $src ls-files | Where-Object { $_ -notmatch '^lfs-mod/' -and $_ -notin @('POSTAVI-LAPTOP.md','postavi-laptop.bat') }   # mod i interne upute samo u rbkBrainShared
foreach ($f in $files) {
  $from = Join-Path $src $f; if (-not (Test-Path -LiteralPath $from)) { continue }
  $to = Join-Path $Javni $f; New-Item -ItemType Directory -Force (Split-Path $to) | Out-Null
  Copy-Item -LiteralPath $from -Destination $to -Force
}
$sn = Join-Path $src 'model\upload\snimke'
if (Test-Path $sn) { New-Item -ItemType Directory -Force (Join-Path $Javni 'model\upload\snimke') | Out-Null; Copy-Item "$sn\*.jpg" (Join-Path $Javni 'model\upload\snimke') -Force }

# 2) tajne -> zamjenski tekst; snimke smiju u javni repo
$api = Join-Path $Javni 'web\ericsson\api.php'
$utf8 = New-Object System.Text.UTF8Encoding($false)   # bez BOM-a (BOM ispred <?php kvari PHP)
if (Test-Path $api) { $t = [IO.File]::ReadAllText($api); [IO.File]::WriteAllText($api, ($t -replace "(const KEY_SHA256 = ')[0-9a-f]{64}(')", '${1}ZAMIJENI_SHA256_KLJUCA$2'), $utf8) }
$gi = Join-Path $Javni '.gitignore'
$t = ([IO.File]::ReadAllLines($gi) | Where-Object { $_ -notmatch '^(model/upload/)?snimke/?$' }) -join "`n"
[IO.File]::WriteAllText($gi, $t + "`n", $utf8)

# 3) sigurnosna provjera: ne objavljuj ako nešto izgleda kao tajna ili osobni podatak
$bad = @()
if (Get-ChildItem -LiteralPath $Javni -Recurse -File -Filter 'lokalno-*' -ErrorAction SilentlyContinue) { $bad += 'lokalno-* datoteka' }
if (Test-Path (Join-Path $Javni 'data')) { $bad += 'mapa data/ (rezultati djece)' }
$txt = Get-ChildItem -LiteralPath $Javni -Recurse -File -Include *.md,*.mjs,*.js,*.json,*.html,*.php,*.bat,*.ps1,*.txt,*.py |
  Where-Object { $_.FullName -notmatch '\\\.git\\' -and $_.Name -ne 'package-lock.json' }
$hits = $txt | Select-String -Pattern '[A-Za-z0-9._%+-]+@(gmail|yahoo|hotmail|outlook)\.[a-z]+', '\b[0-9a-f]{64}\b', 'BEGIN [A-Z ]*PRIVATE KEY', 'ghp_[A-Za-z0-9]{20,}' -AllMatches
if ($hits) { $bad += ($hits | ForEach-Object { "$($_.Path.Substring($Javni.Length+1)):$($_.LineNumber)" }) }
if ($bad) { Write-Host "STOP, ništa nije objavljeno. Provjeri:" -ForegroundColor Red; $bad | ForEach-Object { "  $_" }; exit 1 }

# 4) commit + push (autor bez osobnog e-maila)
git -C $Javni add -A
$changes = git -C $Javni status --short
if (-not $changes) { Write-Host 'Nema promjena za objavu.'; exit 0 }
$changes
if ($Proba) { Write-Host "`nProba: ništa nije objavljeno." -ForegroundColor Yellow; exit 0 }
$id = gh api user --jq .id
git -C $Javni -c user.name="roboZebra & Robokacija" -c user.email="$id+ikunovic@users.noreply.github.com" commit -q -m $Poruka
git -C $Javni push -q origin main
Write-Host "Objavljeno: https://github.com/ikunovic/djed-mraz-utrka" -ForegroundColor Green
