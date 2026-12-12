Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition (Get-Content -Raw "$PSScriptRoot\shot-body.cs") -ReferencedAssemblies System.Drawing
$h = [Win]::Find("Adnan Browser")
if ($h -eq [IntPtr]::Zero) { "pencere-yok"; exit 1 }
[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 800
$r = New-Object Win+R
[Win]::GetWindowRect($h, [ref]$r) | Out-Null
# ayarlar simgesi: sagdan en soldaki dugme
[Win]::Click([int]($r.Rt - 22), [int]($r.T + 57))
Start-Sleep -Milliseconds 1500
[Win]::Shot($h, "$env:TEMP\ab-panel-sag.png")
"bitti"
