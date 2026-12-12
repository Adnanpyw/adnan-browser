Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Image]::FromFile("$env:TEMP\ab-quick.png")
$w = 420; $h = 70
$bmp = New-Object System.Drawing.Bitmap($w, $h)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.DrawImage($src, (New-Object System.Drawing.Rectangle(0,0,$w,$h)), (New-Object System.Drawing.Rectangle(0,0,$w,$h)), [System.Drawing.GraphicsUnit]::Pixel)
$g.Dispose()
$bmp.Save("$env:TEMP\ab-sekme.png", [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose(); $src.Dispose()
"kirpildi"
