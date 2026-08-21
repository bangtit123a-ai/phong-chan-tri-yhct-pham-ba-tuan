$ErrorActionPreference = 'Stop'

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$deployDirectory = [IO.Path]::GetFullPath((Join-Path $projectRoot 'dist'))

if (
  [IO.Path]::GetDirectoryName($deployDirectory) -ne $projectRoot -or
  [IO.Path]::GetFileName($deployDirectory) -ne 'dist'
) {
  throw "Unsafe deployment directory: $deployDirectory"
}

if (Test-Path -LiteralPath $deployDirectory) {
  Remove-Item -LiteralPath $deployDirectory -Recurse -Force
}

New-Item -ItemType Directory -Path $deployDirectory | Out-Null

$publicFiles = @(
  'index.html',
  '_headers',
  '_redirects',
  '_routes.json',
  'robots.txt',
  'site.webmanifest',
  'sitemap.xml',
  'favicon.ico',
  'favicon.png',
  'favicon-48x48.png',
  'favicon-192x192.png',
  'apple-touch-icon.png'
)

foreach ($file in $publicFiles) {
  $source = Join-Path $projectRoot $file
  if (-not (Test-Path -LiteralPath $source -PathType Leaf)) {
    throw "Missing public file: $source"
  }
  Copy-Item -LiteralPath $source -Destination $deployDirectory -Force
}

foreach ($directory in @('css', 'images', 'js', 'pages')) {
  $source = Join-Path $projectRoot $directory
  if (-not (Test-Path -LiteralPath $source -PathType Container)) {
    throw "Missing public directory: $source"
  }
  Copy-Item -LiteralPath $source -Destination $deployDirectory -Recurse -Force
}

$sourceHtmlCount = 1 + (Get-ChildItem -LiteralPath (Join-Path $projectRoot 'pages') -Filter '*.html' -File).Count
$distHtmlCount = (Get-ChildItem -LiteralPath $deployDirectory -Filter '*.html' -File -Recurse).Count

if ($sourceHtmlCount -ne $distHtmlCount) {
  throw "HTML count mismatch: source=$sourceHtmlCount dist=$distHtmlCount"
}

Write-Output "Built $deployDirectory with $distHtmlCount HTML files."
