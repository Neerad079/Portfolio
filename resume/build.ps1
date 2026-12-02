# Builds resume/resume.tex into resume/build/resume.pdf with XeLaTeX (MiKTeX).
# Fails if the PDF is not exactly one page.
#   powershell -File resume/build.ps1            build only
#   powershell -File resume/build.ps1 -Publish   build, then copy to public/ for the site
param([switch]$Publish)

$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$out = Join-Path $here 'build'
$siteFile = Join-Path $here '..\public\Neerad_Resume_Full_Stack.pdf'

$xelatex = (Get-Command xelatex -ErrorAction SilentlyContinue).Source
if (-not $xelatex) {
  $fallback = Join-Path $env:LOCALAPPDATA 'Programs\MiKTeX\miktex\bin\x64\xelatex.exe'
  if (Test-Path $fallback) { $xelatex = $fallback }
  else { throw 'xelatex not found. Install MiKTeX (https://miktex.org/download) and enable automatic package installs.' }
}

New-Item -ItemType Directory -Force $out | Out-Null
Push-Location $here
try {
  # Two passes so hyperref's page labels and links settle.
  foreach ($pass in 1, 2) {
    & $xelatex -interaction=nonstopmode -halt-on-error "-output-directory=$out" resume.tex | Out-Null
    if ($LASTEXITCODE -ne 0) {
      Get-Content (Join-Path $out 'resume.log') | Select-String -Pattern '^!' -Context 0, 3
      throw "xelatex failed (exit $LASTEXITCODE). Full log: $out\resume.log"
    }
  }
} finally { Pop-Location }

# TeX wraps log lines at 79 characters, so join them before matching.
$log = (Get-Content (Join-Path $out 'resume.log') -Raw) -replace "`r?`n", ''
if ($log -match 'Output written on .*?\((\d+) pages?') { $pages = [int]$Matches[1] } else { throw 'Could not read page count from log.' }
if ($log -match 'Overfull \\hbox') { Write-Warning 'Overfull hbox: a line runs past the margin (see resume.log).' }
if ($pages -ne 1) { throw "Resume is $pages pages; it must fit on one. Cut text and rebuild." }

$pdf = Join-Path $out 'resume.pdf'
Write-Host "Built $pdf (1 page)"

if ($Publish) {
  Copy-Item $pdf $siteFile -Force
  Write-Host "Published to $((Resolve-Path $siteFile).Path)"
}
