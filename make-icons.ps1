Add-Type -AssemblyName System.Drawing

function New-IconColor([string]$hex) {
  return [System.Drawing.ColorTranslator]::FromHtml($hex)
}
function New-IconRoundPath([float]$x,[float]$y,[float]$w,[float]$h,[float]$r) {
  $p = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $p.AddArc($x,$y,2*$r,2*$r,180,90)
  $p.AddArc($x+$w-2*$r,$y,2*$r,2*$r,270,90)
  $p.AddArc($x+$w-2*$r,$y+$h-2*$r,2*$r,2*$r,0,90)
  $p.AddArc($x,$y+$h-2*$r,2*$r,2*$r,90,90)
  $p.CloseFigure()
  return $p
}
function Draw-IconRound($g,[float]$x,[float]$y,[float]$w,[float]$h,[float]$r,[string]$fill,[string]$edge,[float]$stroke=2) {
  $p=New-IconRoundPath $x $y $w $h $r
  $b=[System.Drawing.SolidBrush]::new((New-IconColor $fill))
  $g.FillPath($b,$p)
  if($edge) {
    $pen=[System.Drawing.Pen]::new((New-IconColor $edge),$stroke)
    $pen.LineJoin=[System.Drawing.Drawing2D.LineJoin]::Round
    $g.DrawPath($pen,$p); $pen.Dispose()
  }
  $b.Dispose(); $p.Dispose()
}
function Draw-IconDot($g,[float]$x,[float]$y,[float]$w,[float]$h,[string]$color) {
  $b=[System.Drawing.SolidBrush]::new((New-IconColor $color))
  $g.FillEllipse($b,$x,$y,$w,$h); $b.Dispose()
}
function Draw-IconLeaf($g,[float]$x,[float]$y,[float]$angle) {
  $saved=$g.Save()
  $g.TranslateTransform($x,$y); $g.RotateTransform($angle)
  Draw-IconDot $g -4 -11 8 15 "#BCDCC4"
  $g.Restore($saved)
}

# Draw on a high-resolution canvas, then downsample for smooth home-screen icons.
foreach($target in @(
  @{Size=192; File="icon-192.png"},
  @{Size=512; File="icon-512.png"},
  @{Size=512; File="icon-maskable-512.png"},
  @{Size=180; File="apple-touch-icon.png"}
)) {
  $canvas=[System.Drawing.Bitmap]::new(1024,1024)
  $g=[System.Drawing.Graphics]::FromImage($canvas)
  $g.SmoothingMode=[System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.ScaleTransform(4,4)
  $rect=[System.Drawing.RectangleF]::new(0,0,256,256)
  $gradient=[System.Drawing.Drawing2D.LinearGradientBrush]::new($rect,(New-IconColor "#E4F4E4"),(New-IconColor "#B9DCC2"),45)
  $g.FillRectangle($gradient,$rect); $gradient.Dispose()
  # Soft botanical details stay outside the central maskable safe area.
  foreach($leaf in @(@(24,46,-35),@(34,31,35),@(16,25,-50),@(226,214,145),@(240,230,140),@(218,238,205))) {
    Draw-IconLeaf $g $leaf[0] $leaf[1] $leaf[2]
  }
  Draw-IconDot $g 65 205 126 13 "#A9CDB1"
  Draw-IconRound $g 86 193 17 17 5 "#718D77" ""
  Draw-IconRound $g 153 193 17 17 5 "#718D77" ""
  Draw-IconRound $g 72 44 116 158 23 "#96B59D" "#64836B" 2.5
  Draw-IconRound $g 68 40 114 157 22 "#FFF4D9" "#64836B" 2.5
  Draw-IconRound $g 72 44 106 48 17 "#FFF9E9" "#A6B59B" 1.6
  Draw-IconRound $g 72 96 106 97 17 "#FFF9E9" "#A6B59B" 1.6
  Draw-IconRound $g 81 59 6 20 3 "#AECBB4" "#779580" 1
  Draw-IconRound $g 81 112 6 29 3 "#AECBB4" "#779580" 1
  Draw-IconDot $g 151 58 10 10 "#B4D8B6"
  Draw-IconDot $g 150 57 4 4 "#F5FFF1"
  # A small leaf sticker on the door.
  $saved=$g.Save()
  $g.TranslateTransform(136,150)
  $g.RotateTransform(-25)
  Draw-IconDot $g -8 -14 15 26 "#BCDCC4"
  $stem=[System.Drawing.Pen]::new((New-IconColor "#779580"),1.4)
  $g.DrawLine($stem,-1,13,1,-8); $stem.Dispose()
  $g.Restore($saved)
  $g.Dispose()
  $out=[System.Drawing.Bitmap]::new([int]$target.Size,[int]$target.Size)
  $resize=[System.Drawing.Graphics]::FromImage($out)
  $resize.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $resize.DrawImage($canvas,0,0,[int]$target.Size,[int]$target.Size)
  $out.Save((Join-Path $PSScriptRoot $target.File),[System.Drawing.Imaging.ImageFormat]::Png)
  $resize.Dispose(); $out.Dispose(); $canvas.Dispose()
}
