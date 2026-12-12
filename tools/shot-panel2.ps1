Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition (Get-Content -Raw "$PSScriptRoot\shot-body.cs") -ReferencedAssemblies System.Drawing
$h = [Win]::Find("Adnan Browser")
if ($h -eq [IntPtr]::Zero) { "pencere-yok"; exit 1 }
[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 700
$r = New-Object Win+R
[Win]::GetWindowRect($h, [ref]$r) | Out-Null
# ayarlar dugmesi: araç çubuğunun en sağı (1262, 61)
[Win]::Click([int]($r.Rt - 34), [int]($r.T + 61))
Start-Sleep -Milliseconds 1600
[Win]::Shot($h, "$env:TEMP\ab-panel-sag2.png")
"bitti"
