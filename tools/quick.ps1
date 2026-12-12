param([string]$Out = "$env:TEMP\ab-quick.png")
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition (Get-Content -Raw "$PSScriptRoot\shot-body.cs") -ReferencedAssemblies System.Drawing
$h = [Win]::Find("Adnan Browser")
if ($h -eq [IntPtr]::Zero) { "pencere-yok"; exit 1 }
[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 700
# acik pencere varsa kapat: Escape
[Win]::Key(0x1B)
Start-Sleep -Milliseconds 900
[Win]::Shot($h, $Out)
$r = New-Object Win+R
[Win]::GetWindowRect($h, [ref]$r) | Out-Null
"goruntu: $Out ($($r.Rt-$r.L)x$($r.B-$r.T))"
