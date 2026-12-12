Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition (Get-Content -Raw "$PSScriptRoot\shot-body.cs") -ReferencedAssemblies System.Drawing
$h = [Win]::Find("Adnan Browser")
if ($h -eq [IntPtr]::Zero) { "pencere-yok"; exit 1 }
[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 700
$r = New-Object Win+R
[Win]::GetWindowRect($h, [ref]$r) | Out-Null
[Win]::Click([int]($r.Rt - 20), [int]($r.T + 58))
Start-Sleep -Milliseconds 900
[Win]::Click([int]($r.Rt - 20), [int]($r.T + 58))
Start-Sleep -Milliseconds 1400
[Win]::Shot($h, "$env:TEMP\ab-panel-sag3.png")
"bitti"
