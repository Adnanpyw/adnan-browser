Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition (Get-Content -Raw "$PSScriptRoot\shot-body.cs") -ReferencedAssemblies System.Drawing
$h = [Win]::Find("Adnan Browser")
if ($h -eq [IntPtr]::Zero) { "pencere-yok"; exit 1 }
[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 800
$r = New-Object Win+R
[Win]::GetWindowRect($h, [ref]$r) | Out-Null
# adres cubugu -> github.com
[Win]::Click([int](($r.L + $r.Rt) / 2), [int]($r.T + 57))
Start-Sleep -Milliseconds 700
[Win]::TypeText($h, "github.com")
Start-Sleep -Milliseconds 500
[Win]::Key($h, 0x0D)
Start-Sleep -Milliseconds 11000
[Win]::Shot($h, "$env:TEMP\ab-C-github.png")
"bitti"
