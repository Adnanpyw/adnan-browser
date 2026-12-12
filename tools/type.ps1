param([string]$Text = "http://127.0.0.1:62506/", [string]$Out = "$env:TEMP\ab-sayfa.png")
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition (Get-Content -Raw "$PSScriptRoot\shot-body.cs") -ReferencedAssemblies System.Drawing
$h = [Win]::Find("Adnan Browser")
if ($h -eq [IntPtr]::Zero) { "pencere-yok"; exit 1 }
[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 600
$r = New-Object Win+R
[Win]::GetWindowRect($h, [ref]$r) | Out-Null
# adres cubugu: arac cubugunun ortasi
[Win]::Click([int]($r.L + ($r.Rt - $r.L) * 0.5), [int]($r.T + 38 + 23))
Start-Sleep -Milliseconds 400
[Win]::TypeText($h, $Text)
Start-Sleep -Milliseconds 300
[Win]::Key(0x0D)
Start-Sleep -Milliseconds 4500
[Win]::Shot($h, $Out)
"yazildi: $Text -> $Out"
