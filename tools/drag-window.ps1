Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition (Get-Content -Raw "$PSScriptRoot\shot-body.cs") -ReferencedAssemblies System.Drawing
Add-Type @"
using System;using System.Runtime.InteropServices;
public class Wm {
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f,uint dx,uint dy,uint d,IntPtr e);
  public struct R { public int L,T,Rt,B; }
}
"@
$h = [Win]::Find("Adnan Browser")
if ($h -eq [IntPtr]::Zero) { "pencere-yok"; exit 1 }
[Win]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 900
$r = New-Object Wm+R
[Wm]::GetWindowRect($h, [ref]$r) | Out-Null
"once: $($r.L),$($r.T)"
# baslik cubugunun sagindaki bos alandan tut (sekmelerin saginda, dugmelerin solunda)
$sx = [int]($r.Rt - 260); $sy = [int]($r.T + 19)
[Wm]::SetCursorPos($sx, $sy) | Out-Null
Start-Sleep -Milliseconds 200
[Wm]::mouse_event(0x0002, 0, 0, 0, [IntPtr]::Zero)  # sol tus bas
Start-Sleep -Milliseconds 250
for ($i = 1; $i -le 12; $i++) {
  [Wm]::SetCursorPos($sx - $i * 20, $sy + $i * 6) | Out-Null
  Start-Sleep -Milliseconds 45
}
[Wm]::mouse_event(0x0004, 0, 0, 0, [IntPtr]::Zero)  # birak
Start-Sleep -Milliseconds 900
$r2 = New-Object Wm+R
[Wm]::GetWindowRect($h, [ref]$r2) | Out-Null
"sonra: $($r2.L),$($r2.T)"
"hareket: $($r2.L - $r.L), $($r2.T - $r.T)"
[Win]::Shot($h, "$env:TEMP\ab-drag.png")
