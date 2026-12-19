# Klik mišem u LFS / LFS Editor prozoru iz skripte (zaobilazni put: LFS ne prima uvijek sintetički miš).
#   powershell -ExecutionPolicy Bypass -File tools\lfs-klik.ps1 -Title "LFS Editor" -X 0.85 -Y 0.49 [-Method post|send|cursor] [-Info]
#   powershell -ExecutionPolicy Bypass -File tools\lfs-klik.ps1 -Title "LFS Editor" -Key esc
# X i Y su udio klijentskog područja prozora (0..1), pa ne ovise o veličini prozora.
param(
  [string]$Title = "Live for Speed",
  [double]$X = 0.5,
  [double]$Y = 0.5,
  [ValidateSet("post","send","cursor","rel","all")][string]$Method = "all",
  [switch]$Info,
  [double]$ToX = -1,     # povlačenje (drag) do ovog udjela širine
  [double]$ToY = -1,
  [double]$RelScale = 1.0,   # rel: faktor za pomake (LFS osjetljivost miša)
  [switch]$NoClick,
  [string]$Text = "",    # upiši tekst (WM_CHAR) u polje koje LFS trenutno uređuje
  [string]$Key = ""      # umjesto klika pošalji tipku: esc, enter, tab ili kod (npr. 0x45 = E)
)
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class W {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X, Y; }
  public delegate bool EnumProc(IntPtr h, IntPtr p);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc f, IntPtr p);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref POINT p);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, uint d, UIntPtr e);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  public static IntPtr Find(string t) {
    IntPtr found = IntPtr.Zero;
    EnumWindows((h, p) => { var sb = new StringBuilder(256); GetWindowText(h, sb, 256);
      if (IsWindowVisible(h) && sb.ToString().Trim() == t) { found = h; return false; } return true; }, IntPtr.Zero);
    return found;
  }
}
"@
[W]::SetProcessDPIAware() | Out-Null
$h = [W]::Find($Title)
if ($h -eq [IntPtr]::Zero) { Write-Output "Nema prozora '$Title'"; exit 1 }
if ([W]::IsIconic($h)) { [W]::ShowWindow($h, 9) | Out-Null; Start-Sleep -Milliseconds 800 }   # minimiziran prozor ima klijent 0x0: vrati ga (SW_RESTORE)
$r = New-Object W+RECT; [W]::GetClientRect($h, [ref]$r) | Out-Null
$cx = [int]($X * $r.R); $cy = [int]($Y * $r.B)
$p = New-Object W+POINT; $p.X = $cx; $p.Y = $cy; [W]::ClientToScreen($h, [ref]$p) | Out-Null
if ($Info) { Write-Output "prozor $h klijent $($r.R)x$($r.B), klik klijent ($cx,$cy) ekran ($($p.X),$($p.Y))" }
if ($Text) {
  foreach ($ch in $Text.ToCharArray()) { [W]::PostMessage($h, 0x0102, [IntPtr][int]$ch, [IntPtr]1) | Out-Null; Start-Sleep -Milliseconds 25 }
  Write-Output "tekst poslan"; exit 0
}
if ($Key) {
  $vk = switch ($Key) { "esc" { 0x1B } "enter" { 0x0D } "tab" { 0x09 } "bksp" { 0x08 } default { [Convert]::ToInt32($Key, 16) } }
  [W]::PostMessage($h, 0x0100, [IntPtr]$vk, [IntPtr]1) | Out-Null; Start-Sleep -Milliseconds 80
  [W]::PostMessage($h, 0x0101, [IntPtr]$vk, [IntPtr]0xC0000001) | Out-Null
  Write-Output "tipka $Key poslana"; exit 0
}
$lp = [IntPtr](($cy -shl 16) -bor ($cx -band 0xFFFF))
[W]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [W]::SetForegroundWindow($h) | Out-Null; [W]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)   # Alt: inače Windows ne da fokus
Start-Sleep -Milliseconds 300
if ($Method -in "rel","cursor","all" -and [W]::GetForegroundWindow() -ne $h) { Write-Output "PREKID: '$Title' nije u prvom planu, ne klikam"; exit 1 }
if ($ToX -ge 0) {
  $tx = [int]($ToX * $r.R); $ty = if ($ToY -ge 0) { [int]($ToY * $r.B) } else { $cy }
  [W]::PostMessage($h, 0x0200, [IntPtr]0, $lp) | Out-Null; Start-Sleep -Milliseconds 60
  [W]::PostMessage($h, 0x0201, [IntPtr]1, $lp) | Out-Null; Start-Sleep -Milliseconds 80
  for ($i = 1; $i -le 10; $i++) { $ix = $cx + ($tx - $cx) * $i / 10; $iy = $cy + ($ty - $cy) * $i / 10
    [W]::PostMessage($h, 0x0200, [IntPtr]1, [IntPtr](([int]$iy -shl 16) -bor ([int]$ix -band 0xFFFF))) | Out-Null; Start-Sleep -Milliseconds 30 }
  [W]::PostMessage($h, 0x0202, [IntPtr]0, [IntPtr](($ty -shl 16) -bor ($tx -band 0xFFFF))) | Out-Null
  Write-Output "povlačenje poslano"; exit 0
}
function U([int]$v) { if ($v -lt 0) { [uint32]([int64]$v + 4294967296) } else { [uint32]$v } }
if ($Method -eq "rel") {   # LFS 0.8 vodi vlastiti kursor iz relativnih (raw) pomaka: kut gore-lijevo, pa relativno do cilja
  [W]::SetCursorPos($p.X, $p.Y) | Out-Null
  for ($i = 0; $i -lt 40; $i++) { [W]::mouse_event(0x0001, (U -100), (U -100), 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 5 }
  $sx = [int]($cx * $RelScale); $sy = [int]($cy * $RelScale); $n = 40
  for ($i = 0; $i -lt $n; $i++) { $dx = [int]([math]::Floor($sx * ($i + 1) / $n) - [math]::Floor($sx * $i / $n)); $dy = [int]([math]::Floor($sy * ($i + 1) / $n) - [math]::Floor($sy * $i / $n))
    [W]::mouse_event(0x0001, (U $dx), (U $dy), 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 5 }
  Start-Sleep -Milliseconds 150
  if ($NoClick) { Write-Output "pomak (rel) bez klika"; exit 0 }
  [W]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 90
  [W]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
  Write-Output "klik (rel) poslan"; exit 0
}
if ($Method -in "cursor","all") {
  [W]::SetCursorPos($p.X, $p.Y) | Out-Null; Start-Sleep -Milliseconds 120
  [W]::mouse_event(0x0001, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 60   # mali pomak da LFS osvježi kursor
  [W]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 90   # lijevo dolje
  [W]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 90   # lijevo gore
}
if ($Method -in "post","all") {
  [W]::PostMessage($h, 0x0200, [IntPtr]0, $lp) | Out-Null; Start-Sleep -Milliseconds 60
  [W]::PostMessage($h, 0x0201, [IntPtr]1, $lp) | Out-Null; Start-Sleep -Milliseconds 90
  [W]::PostMessage($h, 0x0202, [IntPtr]0, $lp) | Out-Null
}
if ($Method -eq "send") {
  [W]::SendMessage($h, 0x0200, [IntPtr]0, $lp) | Out-Null
  [W]::SendMessage($h, 0x0201, [IntPtr]1, $lp) | Out-Null; Start-Sleep -Milliseconds 90
  [W]::SendMessage($h, 0x0202, [IntPtr]0, $lp) | Out-Null
}
Write-Output "klik ($Method) poslan"
