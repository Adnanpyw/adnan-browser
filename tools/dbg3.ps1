Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition (Get-Content -Raw "$PSScriptRoot\shot-body.cs") -ReferencedAssemblies System.Drawing
$h = [Win]::Find("Adnan Browser")
[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 500
$r = New-Object Win+R
[Win]::GetWindowRect($h, [ref]$r) | Out-Null
$x = [int](($r.L + $r.Rt) / 2); $y = [int]($r.T + 57)
[Win]::Click($x, $y)
Start-Sleep -Milliseconds 500
# Ctrl+A ile temizle, sonra yaz
[Win]::Key($h, 0x11)  # Ctrl basili degil, PostMessage ile calismaz: sadece yaz
[Win]::TypeText($h, "ornek.com")
Start-Sleep -Milliseconds 600
[Win]::Key($h, 0x0D)
Start-Sleep -Milliseconds 9000
[Win]::Shot($h, "$env:TEMP\ab-nav2.png")
"bitti: $env:TEMP\ab-nav2.png"
