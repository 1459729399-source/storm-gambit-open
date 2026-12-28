# Build-time tools only. Pin both NuGet archives, including on cache hits.
param([Parameter(Mandatory)][ValidatePattern('^\d+\.\d+\.\d+$')][string]$BuildVersion)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$version = '5.0.2'
$cache = Join-Path $PSScriptRoot '..\.cache\installer-tools'
$null = New-Item -ItemType Directory -Force -Path $cache
$packages = @{
    'wix'                    = 'F30EF0C74E2A986126539C5780BE93AC24E8136EAF723B1937B26272703AE173'
    'wixtoolset.ui.wixext'   = '5EF2C707614B9F70B6BBADD2D4ABCB4124EFEE215E9B16BFBC80113079A604C7'
}
foreach ($module in $packages.Keys) {
    $file = "$module.$version.nupkg"
    $archive = Join-Path $cache $file
    if (!(Test-Path -LiteralPath $archive -PathType Leaf)) {
        $url = "https://api.nuget.org/v3-flatcontainer/$module/$version/$file"
        Invoke-WebRequest -Uri $url -OutFile $archive -TimeoutSec 180
    }
    if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $packages[$module]) {
        throw "WiX package checksum mismatch. Check $archive"
    }
    $destination = Join-Path $PSScriptRoot "..\.cache\installer-$BuildVersion\tools\$module-$version"
    [IO.Compression.ZipFile]::ExtractToDirectory($archive, $destination, $true)
}
