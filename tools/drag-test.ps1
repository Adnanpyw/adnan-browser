Add-Type @"
using System;
using System.Runtime.InteropServices;
public class D {
  [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(POINT p);
  [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr h, uint f);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, uint d, IntPtr e);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
  public struct POINT { public int X, Y; }
  public struct RECT { public int L, T, R, B; }
}
"@
$p = Get-Process electron | Where-Object { $_.MainWindowTitle } | Select-Object -First 1
$top = [D]::GetAncestor($p.MainWindowHandle, 2)   # GA_ROOT
$r = New-Object D+RECT
[D]::GetWindowRect($top, [ref]$r) | Out-Null
Write-Output "kok pencere $($r.L),$($r.T) boyut $($r.R - $r.L)x$($r.B - $r.T)"
$s = New-Object -ComObject WScript.Shell
$s.AppActivate("Adnan Browser") | Out-Null
Start-Sleep -Milliseconds 800
# başlık çubuğunun boş alanı (sağdaki butonların solunda): üstten +18, soldan +700
$sx = $r.L + 700
$sy = $r.T + 18
$pt = New-Object D+POINT
$pt.X = $sx
$pt.Y = $sy
$under = [D]::WindowFromPoint($pt)
Write-Output "nokta altindaki pencere kok mu: $([D]::GetAncestor($under,2) -eq $top) (0x$($under.ToString('X')))"
[D]::SetCursorPos($sx, $sy) | Out-Null
Start-Sleep -Milliseconds 400
[D]::mouse_event(0x0002, 0, 0, 0, [IntPtr]::Zero)
Start-Sleep -Milliseconds 400
for ($i = 1; $i -le 16; $i++) {
  [D]::SetCursorPos(($sx + ($i * 10)), ($sy + ($i * 7))) | Out-Null
  Start-Sleep -Milliseconds 45
}
[D]::mouse_event(0x0004, 0, 0, 0, [IntPtr]::Zero)
Start-Sleep -Milliseconds 700
$r2 = New-Object D+RECT
[D]::GetWindowRect($top, [ref]$r2) | Out-Null
$d = [math]::Abs($r2.L - $r.L) + [math]::Abs($r2.T - $r.T)
Write-Output "sonra $($r2.L),$($r2.T) | fark $d px"
if ($d -gt 20) { Write-Output "SONUC: SURUKLENDI OK" } else { Write-Output "SONUC: SURUKLENMEDI HAYIR" }
