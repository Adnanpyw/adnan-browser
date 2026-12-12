Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition (Get-Content -Raw "$PSScriptRoot\shot-body.cs") -ReferencedAssemblies System.Drawing
$h = [Win]::Find("Adnan Browser")
if ($h -eq [IntPtr]::Zero) { "pencere-yok"; exit 1 }
[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 800
$r = New-Object Win+R
[Win]::GetWindowRect($h, [ref]$r) | Out-Null
# adres cubugu: pencerenin ustunden ~85px asagi, ortada
[Win]::Click([int](($r.L + $r.Rt) / 2), [int]($r.T + 85))
Start-Sleep -Milliseconds 600
[Win]::TypeText($h, "github.com")
Start-Sleep -Milliseconds 400
[Win]::Key($h, 0x0D)
Start-Sleep -Milliseconds 7000
[Win]::Shot($h, "$env:TEMP\ab-nav.png")
"goruntu: $env:TEMP\ab-nav.png"
