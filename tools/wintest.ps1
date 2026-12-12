Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition (Get-Content -Raw "$PSScriptRoot\shot-body.cs") -ReferencedAssemblies System.Drawing
Add-Type @"
using System;using System.Runtime.InteropServices;
public class Wz {
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h,int c);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
  public struct R { public int L,T,Rt,B; }
}
"@
$h = [Win]::Find("Adnan Browser")
if ($h -eq [IntPtr]::Zero) { "pencere-yok"; exit 1 }
[Wz]::ShowWindow($h, 9) | Out-Null
[Wz]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 900

function Rect() { $r = New-Object Wz+R; [Wz]::GetWindowRect($h, [ref]$r) | Out-Null; return $r }
$r = Rect
$cy = $r.T + 19
"baslangic: $($r.Rt-$r.L)x$($r.B-$r.T) simge=$([Wz]::IsIconic($h)) tam=$([Wz]::IsZoomed($h))"

# 1) KUCULT (sagdan 3.)
[Win]::Click([int]($r.Rt - 44 * 2 - 22), [int]$cy)
Start-Sleep -Milliseconds 1400
"kucult -> simge=$([Wz]::IsIconic($h))"
[Wz]::ShowWindow($h, 9) | Out-Null
[Wz]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 1000

# 2) BUYUT (sagdan 2.)
$r = Rect
[Win]::Click([int]($r.Rt - 44 - 22), [int]($r.T + 19))
Start-Sleep -Milliseconds 1400
"buyut -> tam=$([Wz]::IsZoomed($h))"
$r2 = Rect
"buyut boyut: $($r2.Rt-$r2.L)x$($r2.B-$r2.T)"
# geri kucult
[Win]::Click([int]($r2.Rt - 44 - 22), [int]($r2.T + 19))
Start-Sleep -Milliseconds 1200
"geri -> tam=$([Wz]::IsZoomed($h))"
$r3 = Rect
"geri boyut: $($r3.Rt-$r3.L)x$($r3.B-$r3.T)"
