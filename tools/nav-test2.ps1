Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition (Get-Content -Raw "$PSScriptRoot\shot-body.cs") -ReferencedAssemblies System.Drawing
$h = [Win]::Find("Adnan Browser")
if ($h -eq [IntPtr]::Zero) { "pencere-yok"; exit 1 }
[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 900
$r = New-Object Win+R
[Win]::GetWindowRect($h, [ref]$r) | Out-Null
[Win]::Shot($h, "$env:TEMP\ab-A-baslangic.png")
# adres cubugu -> wikipedia
[Win]::Click([int](($r.L + $r.Rt) / 2), [int]($r.T + 57))
Start-Sleep -Milliseconds 600
[Win]::TypeText($h, "tr.wikipedia.org")
Start-Sleep -Milliseconds 400
[Win]::Key($h, 0x0D)
Start-Sleep -Milliseconds 10000
[Win]::Shot($h, "$env:TEMP\ab-B-site.png")
"bitti"
