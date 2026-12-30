Add-Type -AssemblyName System.Drawing
function New-RoundedPath([float]$x,[float]$y,[float]$w,[float]$h,[float]$r) {
  $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $path.AddArc($x,$y,2*$r,2*$r,180,90)
  $path.AddArc($x+$w-2*$r,$y,2*$r,2*$r,270,90)
  $path.AddArc($x+$w-2*$r,$y+$h-2*$r,2*$r,2*$r,0,90)
  $path.AddArc($x,$y+$h-2*$r,2*$r,2*$r,90,90)
  $path.CloseFigure()
  return $path
}
foreach ($size in @(192,512)) {
  $bitmap = [System.Drawing.Bitmap]::new($size,$size)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml("#f8f4eb"))
  $graphics.ScaleTransform($size/192.0,$size/192.0)
  $outline = [System.Drawing.Pen]::new([System.Drawing.ColorTranslator]::FromHtml("#587361"),4)
  $fill = [System.Drawing.SolidBrush]::new([System.Drawing.ColorTranslator]::FromHtml("#d5eddd"))
  $path = New-RoundedPath 48 22 96 148 17
  $graphics.FillPath($fill,$path)
  $graphics.DrawPath($outline,$path)
  $graphics.DrawLine($outline,49,78,143,78)
  $graphics.DrawLine($outline,64,49,64,64)
  $graphics.DrawLine($outline,64,94,64,119)
  $bitmap.Save((Join-Path $PSScriptRoot "icon-$size.png"),[System.Drawing.Imaging.ImageFormat]::Png)
  $path.Dispose(); $fill.Dispose(); $outline.Dispose(); $graphics.Dispose(); $bitmap.Dispose()
}
