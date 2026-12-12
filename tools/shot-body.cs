using System;
using System.Text;
using System.Drawing;
using System.Runtime.InteropServices;

public class Win {
  public delegate bool Cb(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(Cb cb, IntPtr l);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int m);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, uint d, int e);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint flags);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);

  public struct R { public int L, T, Rt, B; }

  public static IntPtr Find(string title) {
    IntPtr res = IntPtr.Zero;
    EnumWindows((h, l) => {
      StringBuilder t = new StringBuilder(256);
      GetWindowText(h, t, 256);
      R r; GetWindowRect(h, out r);
      if (t.ToString() == title && (r.Rt - r.L) > 400 && IsWindowVisible(h)) { res = h; return false; }
      return true;
    }, IntPtr.Zero);
    return res;
  }

  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, int extra);

  /* Tek bir tus gonderir (Escape = 0x1B). */
  public static void Key(byte vk) {
    keybd_event(vk, 0, 0, 0);
    System.Threading.Thread.Sleep(60);
    keybd_event(vk, 0, 2, 0);
  }

  /* Yazma: WM_CHAR ile her karakteri pencereye gonderir (unicode). */
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);

  public static void TypeText(IntPtr h, string text) {
    foreach (char c in text) {
      PostMessage(h, 0x0102, (IntPtr)c, IntPtr.Zero);
      System.Threading.Thread.Sleep(25);
    }
  }

  public static void Click(int x, int y) {
    SetCursorPos(x, y);
    System.Threading.Thread.Sleep(200);
    mouse_event(0x0002, 0, 0, 0, 0);
    mouse_event(0x0004, 0, 0, 0, 0);
  }

  /* PrintWindow pencereyi kendi iceriginden cizer: arkasinda baska pencere
     olsa bile dogru goruntu cikar. */
  public static void Shot(IntPtr h, string path) {
    R r; GetWindowRect(h, out r);
    int w = r.Rt - r.L, hh = r.B - r.T;
    Bitmap bmp = new Bitmap(w, hh);
    Graphics g = Graphics.FromImage(bmp);
    IntPtr hdc = g.GetHdc();
    PrintWindow(h, hdc, 2);
    g.ReleaseHdc(hdc);
    g.Dispose();
    bmp.Save(path, System.Drawing.Imaging.ImageFormat.Png);
    bmp.Dispose();
  }
}
