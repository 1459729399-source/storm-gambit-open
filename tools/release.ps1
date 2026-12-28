# Run after npm run package. Validate every entry against the runnable local copy.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$version = (Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $root 'package.json') | ConvertFrom-Json).version
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Unexpected build version' }
$name = 'StormGambitOpen-win32-x64'
$source = (Resolve-Path -LiteralPath (Join-Path $root ".cache\build\$name")).Path
if (-not (Test-Path -LiteralPath (Join-Path $source 'NOTICE.md') -PathType Leaf) -or -not (Test-Path -LiteralPath (Join-Path $source 'COPYING') -PathType Leaf)) {
    throw 'Missing COPYING or NOTICE.md in the staged client. Run npm run package before creating the ZIP.'
}
$local = (Resolve-Path -LiteralPath (Join-Path $env:LOCALAPPDATA "StormGambitOpen\$version\$name")).Path
$exe = Join-Path $local '暴雨弈局开源版.exe'
if (-not (Test-Path -LiteralPath $exe -PathType Leaf)) { throw 'Missing executable' }
$release = Join-Path $root 'release'
New-Item -ItemType Directory -Path $release -Force | Out-Null
$zip = Join-Path $release "StormGambitOpen-$version-win64.zip"
$temp = Join-Path $root ('.cache\portable-' + [Guid]::NewGuid().ToString('N') + '.zip')
[IO.Compression.ZipFile]::CreateFromDirectory($source,$temp,[IO.Compression.CompressionLevel]::Optimal,$true,[Text.Encoding]::UTF8)
$archive = [IO.Compression.ZipFile]::OpenRead($temp)
$checked = 0
try {
    foreach ($entry in $archive.Entries) {
        if (-not $entry.Name) { continue }
        $normalized = $entry.FullName.Replace('\','/')
        if (-not $normalized.StartsWith($name + '/')) { throw 'Unexpected archive root' }
        $relative = $normalized.Substring($name.Length + 1)
        $full = [IO.Path]::GetFullPath((Join-Path $local $relative))
        if (-not $full.StartsWith($local + '\',[StringComparison]::OrdinalIgnoreCase)) { throw 'Archive path outside local build' }
        $expected = (Get-FileHash -Algorithm SHA256 -LiteralPath $full).Hash
        $stream = $entry.Open()
        try { $actual = (Get-FileHash -Algorithm SHA256 -InputStream $stream).Hash } finally { $stream.Dispose() }
        if ($actual -ne $expected) { throw "Archive mismatch $relative" }
        $checked++
    }
    if ($checked -ne (Get-ChildItem -LiteralPath $source -Recurse -File).Count) { throw 'File count mismatch' }
} finally { $archive.Dispose() }
Copy-Item -LiteralPath $temp -Destination $zip -Force
$hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $zip).Hash
if ($hash -ne (Get-FileHash -Algorithm SHA256 -LiteralPath $temp).Hash) { throw 'Portable ZIP copy failed' }
if ([IO.Path]::GetDirectoryName($temp) -eq (Join-Path $root '.cache')) { Remove-Item -LiteralPath $temp -Force }
($hash.ToLower() + '  ' + [IO.Path]::GetFileName($zip)) | Set-Content -Encoding ASCII -LiteralPath ($zip + '.sha256')
& (Join-Path $PSScriptRoot 'shortcut.ps1')
Write-Output "Verified $checked files"
Write-Output $zip
Write-Output $hash
