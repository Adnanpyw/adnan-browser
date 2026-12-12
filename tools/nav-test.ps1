Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition (Get-Content -Raw "$PSScriptRoot\shot-body.cs") -ReferencedAssemblies System.Drawing
$h = [Win]::Find("Adnan Browser")
if ($h -eq [IntPtr]::Zero) { "pencere-yok"; exit 1 }
[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 700
$r = New-Object Win+R
[Win]::GetWindowRect($h, [ref]$r) | Out-Null
[Win]::Shot($h, "$env:TEMP\ab-1-baslangic.png")
# 1) adres cubugu -> example.com
[Win]::Click([int](($r.L + $r.Rt) / 2), [int]($r.T + 57))
Start-Sleep -Milliseconds 500
[Win]::TypeText($h, "example.com")
Start-Sleep -Milliseconds 400
[Win]::Key($h, 0x0D)
Start-Sleep -Milliseconds 8000
[Win]::Shot($h, "$env:TEMP\ab-2-site.png")
# 2) yeni sekme dugmesi (+)
[Win]::Click([int]($r.L + 292), [int]($r.T + 20))
Start-Sleep -Milliseconds 2500
[Win]::Shot($h, "$env:TEMP\ab-3-yenisekme.png")
"bitti"
