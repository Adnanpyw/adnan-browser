Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition (Get-Content -Raw "$PSScriptRoot\shot-body.cs") -ReferencedAssemblies System.Drawing
$h = [Win]::Find("Adnan Browser")
if ($h -eq [IntPtr]::Zero) { "pencere-yok"; exit 1 }
[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 600
$r = New-Object Win+R
[Win]::GetWindowRect($h, [ref]$r) | Out-Null
# adres cubugu gercek konumu: toolbar y=38..76, omni ortada
$x = [int](($r.L + $r.Rt) / 2)
$y = [int]($r.T + 57)
"tik: $x,$y"
[Win]::Click($x, $y)
Start-Sleep -Milliseconds 700
[Win]::TypeText($h, "example.com")
Start-Sleep -Milliseconds 800
[Win]::Shot($h, "$env:TEMP\ab-yazi.png")
"yazi goruntusu: $env:TEMP\ab-yazi.png"
