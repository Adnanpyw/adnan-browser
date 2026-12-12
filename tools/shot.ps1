Add-Type -AssemblyName System.Drawing
$src = Get-Content -Raw "$PSScriptRoot\shot-body.cs"
Add-Type -TypeDefinition $src -ReferencedAssemblies System.Drawing

$h = [Win]::Find("Adnan Browser")
if ($h -eq [IntPtr]::Zero) { Write-Output "pencere-yok"; exit 1 }

$r = New-Object Win+R
[Win]::GetWindowRect($h, [ref]$r) | Out-Null
$w = $r.Rt - $r.L; $hh = $r.B - $r.T

[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 700
# Ayarlar dugmesi: sagdaki disli. Baslik cubugu yuksekligi ~38px, arac cubugu ~46px;
# dugme arac cubugunun dikey ortasinda.
[Win]::Click([int]($r.L + $w - 46), [int]($r.T + 38 + 23))
Start-Sleep -Milliseconds 900
[Win]::Shot($h, "$env:TEMP\ab-ayarlar3.png")

[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 500
[Win]::Shot($h, "$env:TEMP\ab-ayarlar4.png")

Write-Output ("pencere: {0},{1} {2}x{3} hwnd={4}" -f $r.L, $r.T, $w, $hh, $h)

# Sistem paneli dugmesi: Ayarlar kartindaki kisayol seridinde 2. satir 4. dugme
$ax = $r.L + $w - 98; $ay = $r.T + 38 + 23
[Win]::Click($ax, $ay)
Start-Sleep -Milliseconds 1800
[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 400
[Win]::Shot($h, "$env:TEMP\ab-sistem.png")
Write-Output "sistem paneli goruntusu alindi"
