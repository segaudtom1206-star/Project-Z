$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$launcherDir = Join-Path $PSScriptRoot 'launcher'
$portraitPath = Join-Path $repoRoot 'public\assets\lockdown\survivor_portrait_bo2.png'
$icoPath = Join-Path $launcherDir 'lockdown.ico'
$csPath = Join-Path $launcherDir 'LockdownLauncher.cs'
$outExe = Join-Path $repoRoot 'LOCKDOWN.exe'

if (-not (Test-Path $portraitPath)) {
  throw "Missing portrait icon source: $portraitPath"
}
if (-not (Test-Path $csPath)) {
  throw "Missing launcher C# source: $csPath"
}

Add-Type -AssemblyName System.Drawing

function New-MultiSizeIco {
  param(
    [string]$SourcePng,
    [string]$OutputIco
  )

  $sizes = @(32, 64, 256)
  $pngFrames = New-Object System.Collections.Generic.List[byte[]]

  $srcImg = [System.Drawing.Image]::FromFile($SourcePng)
  try {
    foreach ($sz in $sizes) {
      $bmp = New-Object System.Drawing.Bitmap($sz, $sz, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      try {
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        try {
          $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
          $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
          $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
          $g.Clear([System.Drawing.Color]::Transparent)

          # Dark BO2 comic ink emblem badge behind the skull portrait
          $pad = [Math]::Max(1, [int][Math]::Round($sz * 0.04))
          $badgeSize = $sz - ($pad * 2)
          $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(245, 17, 12, 11))
          $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 242, 100, 25), [Math]::Max(2.0, $sz * 0.06))
          try {
            $g.FillEllipse($bgBrush, $pad, $pad, $badgeSize, $badgeSize)
            $g.DrawEllipse($borderPen, $pad, $pad, $badgeSize, $badgeSize)
          } finally {
            $bgBrush.Dispose()
            $borderPen.Dispose()
          }

          $inset = [Math]::Max(3, [int][Math]::Round($sz * 0.10))
          $g.DrawImage($srcImg, $inset, $inset, $sz - ($inset * 2), $sz - ($inset * 2))
        } finally {
          $g.Dispose()
        }

        $ms = New-Object System.IO.MemoryStream
        try {
          $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
          $pngFrames.Add($ms.ToArray())
        } finally {
          $ms.Dispose()
        }
      } finally {
        $bmp.Dispose()
      }
    }
  } finally {
    $srcImg.Dispose()
  }

  $fs = New-Object System.IO.FileStream($OutputIco, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write)
  try {
    $bw = New-Object System.IO.BinaryWriter($fs)
    try {
      # ICONDIR: Reserved(2)=0, Type(2)=1, Count(2)
      $bw.Write([UInt16]0)
      $bw.Write([UInt16]1)
      $bw.Write([UInt16]$sizes.Count)

      $offset = 6 + (16 * $sizes.Count)
      for ($i = 0; $i -lt $sizes.Count; $i++) {
        $sz = $sizes[$i]
        $frame = $pngFrames[$i]
        $dimByte = if ($sz -ge 256) { [byte]0 } else { [byte]$sz }

        $bw.Write($dimByte)              # bWidth
        $bw.Write($dimByte)              # bHeight
        $bw.Write([byte]0)               # bColorCount
        $bw.Write([byte]0)               # bReserved
        $bw.Write([UInt16]1)             # wPlanes
        $bw.Write([UInt16]32)            # wBitCount
        $bw.Write([UInt32]$frame.Length) # dwBytesInRes
        $bw.Write([UInt32]$offset)       # dwImageOffset

        $offset += $frame.Length
      }

      foreach ($frame in $pngFrames) {
        $bw.Write($frame)
      }
    } finally {
      $bw.Dispose()
    }
  } finally {
    $fs.Dispose()
  }
}

New-MultiSizeIco -SourcePng $portraitPath -OutputIco $icoPath

$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $csc)) {
  $csc = 'C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe'
}
if (-not (Test-Path $csc)) {
  throw 'Cannot locate .NET Framework csc.exe compiler.'
}

& $csc `
  /nologo `
  /target:winexe `
  /optimize+ `
  "/win32icon:$icoPath" `
  /r:System.Windows.Forms.dll `
  /r:System.Drawing.dll `
  "/out:$outExe" `
  "$csPath"

if ($LASTEXITCODE -ne 0) {
  throw "csc.exe failed with exit code $LASTEXITCODE"
}

$exeInfo = Get-Item $outExe
Write-Host "Built $($exeInfo.FullName) ($($exeInfo.Length) bytes)"
