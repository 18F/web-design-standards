param(
  [Parameter(Mandatory=$true)][ValidateSet('Apply','Restore','Read')][string]$Action,
  [ValidateSet('light','dark')][string]$Palette,
  [Parameter(Mandatory=$true)][string]$StateFile
)

$ErrorActionPreference = 'Stop'

# The trusted repositories from the harness configuration, read as
# harness-config.mjs reads them: the first package.json at or above this
# script with an accessibilityHarness field. A missing or malformed list, or no
# configuration at all, trusts no repository.
function Get-TrustedRepositories {
  for ($directory = $PSScriptRoot; $directory; $directory = Split-Path -Parent $directory) {
    $manifest = Join-Path $directory 'package.json'
    if (-not (Test-Path -LiteralPath $manifest -PathType Leaf)) { continue }
    $harness = (Get-Content -LiteralPath $manifest -Raw -Encoding UTF8 | ConvertFrom-Json).accessibilityHarness
    if (-not $harness) { continue }
    $listed = $harness.trustedRepositories
    if ($listed -isnot [System.Array]) { return @() }
    return @($listed | Where-Object { $_ -is [string] -and $_ -ne '' })
  }
  return @()
}

# This changes desktop state. It must never run on a developer's computer or a
# persistent self-hosted runner, even when invoked directly outside Vitest.
$trustedRepositories = @(Get-TrustedRepositories)
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or
    -not $env:GITHUB_REPOSITORY -or $env:GITHUB_REPOSITORY -notin $trustedRepositories -or
    $env:RUNNER_OS -ne 'Windows' -or $env:ACCESSIBILITY_WINDOWS_CONTRAST -ne '1' -or
    $env:NATIVE_DESKTOP_ALLOWED -ne '1') {
  throw 'Windows contrast tests require an explicitly enabled disposable GitHub-hosted Windows runner.'
}

# Phase timestamps go to stderr so stdout remains a single JSON result. A
# parent-process timeout must reveal whether native binding, theme switching or
# bounded color stabilization was still in progress; no setup retry is added.
$contrastPhaseTimer = [Diagnostics.Stopwatch]::StartNew()
function Trace-ContrastPhase([string]$message) {
  [Console]::Error.WriteLine("Windows contrast $Action +$($contrastPhaseTimer.ElapsedMilliseconds)ms: $message")
}
Trace-ContrastPhase 'compiling native bindings'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class HighContrastSettings {
  [StructLayout(LayoutKind.Sequential)]
  public struct HIGHCONTRAST { public uint Size; public uint Flags; public IntPtr Scheme; }
  [DllImport("user32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
  private static extern bool SystemParametersInfoW(uint action, uint size, ref HIGHCONTRAST value, uint flags);
  [DllImport("user32.dll", SetLastError=true)]
  public static extern bool SetSysColors(int count, int[] indices, uint[] colors);
  [DllImport("user32.dll")]
  public static extern uint GetSysColor(int index);
  [DllImport("user32.dll")]
  private static extern bool SetCursorPos(int x, int y);
  // The desktop's real pointer hovers whatever lies under it in the headed
  // browser, and Chromium's forced colors paint a hovered field's border in
  // Highlight and a hovered tooltip trigger shows its tooltip. A test's own
  // pointer moves are synthetic and leave the real pointer where it was, so
  // park it in the screen corner, where only a window frame or the desktop
  // can be.
  public static void ParkCursor() {
    if (!SetCursorPos(0, 0)) throw new Exception("SetCursorPos failed");
  }
  public static HIGHCONTRAST Read() {
    var value = new HIGHCONTRAST(); value.Size = (uint)Marshal.SizeOf(value);
    if (!SystemParametersInfoW(0x42, value.Size, ref value, 0)) throw new Exception("SPI_GETHIGHCONTRAST failed");
    return value;
  }
  public static string Scheme(HIGHCONTRAST value) { return Marshal.PtrToStringUni(value.Scheme); }
  public static void Set(uint flags, string scheme) {
    var value = new HIGHCONTRAST(); value.Size = (uint)Marshal.SizeOf(value);
    value.Flags = flags; value.Scheme = Marshal.StringToHGlobalUni(scheme ?? "");
    try {
      if (!SystemParametersInfoW(0x43, value.Size, ref value, 2)) throw new Exception("SPI_SETHIGHCONTRAST failed");
    } finally { Marshal.FreeHGlobal(value.Scheme); }
  }
}
'@
Trace-ContrastPhase 'native bindings ready'

$colorIndices = [ordered]@{
  Scrollbar=0; Background=1; ActiveTitle=2; InactiveTitle=3; Menu=4; Window=5;
  WindowFrame=6; MenuText=7; WindowText=8; TitleText=9; ActiveBorder=10;
  InactiveBorder=11; AppWorkspace=12; Hilight=13; HilightText=14; ButtonFace=15;
  ButtonShadow=16; GrayText=17; ButtonText=18; InactiveTitleText=19;
  ButtonHilight=20; ButtonDkShadow=21; ButtonLight=22; InfoText=23; InfoWindow=24;
  HotTrackingColor=26; GradientActiveTitle=27; GradientInactiveTitle=28;
  MenuHilight=29; MenuBar=30
}

function Get-State {
  $state = [HighContrastSettings]::Read()
  [ordered]@{
    flags = $state.Flags
    scheme = [HighContrastSettings]::Scheme($state)
    indices = @($colorIndices.Values)
    colors = @($colorIndices.Values | ForEach-Object { [HighContrastSettings]::GetSysColor($_) })
  }
}

function Set-Colors($indices, $colors) {
  if (-not [HighContrastSettings]::SetSysColors($indices.Count, [int[]]$indices, [System.UInt32[]]$colors)) {
    throw 'SetSysColors failed'
  }
}

# SPI changes the theme, while SetSysColors broadcasts another settings change.
# Neither call is a barrier for the theme service or browser. Wait for the OS
# transition before applying the installed palette, then require stable exact
# readback. This is environment setup, never a retry of product assertions.
# https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setsyscolors
function Set-SettledColors($flags, $indices, $colors) {
  Trace-ContrastPhase 'waiting for stable theme readback'
  $timer = [Diagnostics.Stopwatch]::StartNew()
  $previous = ''
  $stableSince = 0
  do {
    $state = Get-State
    $key = "$($state.flags):$($state.colors -join ',')"
    if ($key -ne $previous -or $state.flags -ne $flags) {
      $stableSince = $timer.ElapsedMilliseconds
      $previous = $key
    } elseif ($timer.ElapsedMilliseconds - $stableSince -ge 1000) { break }
    if ($timer.ElapsedMilliseconds -ge 8000) {
      throw "Windows theme did not settle before applying colors: $key"
    }
    Start-Sleep -Milliseconds 100
  } while ($true)

  Trace-ContrastPhase 'applying palette colors'
  Set-Colors $indices $colors
  Trace-ContrastPhase 'waiting for exact stable palette readback'
  $timer.Restart()
  $stableSince = 0
  $reapplied = $false
  do {
    $actualFlags = [HighContrastSettings]::Read().Flags
    $actualColors = @($indices | ForEach-Object { [HighContrastSettings]::GetSysColor($_) })
    if ($actualFlags -ne $flags -or ($actualColors -join ',') -ne ($colors -join ',')) {
      $stableSince = $timer.ElapsedMilliseconds
      # One late theme update may overwrite the custom session colors. Reapply
      # once, then fail if exact values cannot remain stable within the bound.
      if (-not $reapplied -and $actualFlags -eq $flags) {
        Set-Colors $indices $colors
        $reapplied = $true
      }
    } elseif ($timer.ElapsedMilliseconds - $stableSince -ge 1500) { return }
    if ($timer.ElapsedMilliseconds -ge 8000) {
      throw "Windows colors did not remain stable. Expected flags=$flags colors=$($colors -join ','); actual flags=$actualFlags colors=$($actualColors -join ',')"
    }
    Start-Sleep -Milliseconds 100
  } while ($true)
}

if ($Action -eq 'Read') {
  Trace-ContrastPhase 'reading current palette'
  $state = [HighContrastSettings]::Read()
  [ordered]@{
    active = ($state.Flags -band 1) -ne 0
    flags = $state.Flags
    window = [HighContrastSettings]::GetSysColor(5)
    windowText = [HighContrastSettings]::GetSysColor(8)
  } | ConvertTo-Json -Compress
  exit 0
}

if ($Action -eq 'Restore') {
  if (-not (Test-Path -LiteralPath $StateFile)) { exit 0 }
  $saved = Get-Content -LiteralPath $StateFile -Raw | ConvertFrom-Json
  Trace-ContrastPhase 'restoring original contrast settings'
  [HighContrastSettings]::Set([uint32]$saved.flags, [string]$saved.scheme)
  Set-SettledColors ([uint32]$saved.flags) $saved.indices $saved.colors
  $restored = Get-State
  if ($restored.flags -ne $saved.flags -or
      ($restored.colors -join ',') -ne ($saved.colors -join ',')) {
    throw 'The original Windows contrast settings were not restored'
  }
  Remove-Item -LiteralPath $StateFile
  $restored | ConvertTo-Json -Compress
  exit 0
}

if (-not $Palette) { throw 'Apply requires a light or dark palette' }
if (Test-Path -LiteralPath $StateFile) { throw 'An earlier Windows contrast test has not restored its state' }
Trace-ContrastPhase 'saving original contrast settings'
$original = Get-State
$original | ConvertTo-Json | Set-Content -LiteralPath $StateFile -Encoding UTF8

try {
  $filename = if ($Palette -eq 'light') { 'hcwhite.theme' } else { 'hcblack.theme' }
  $themeFile = Join-Path $env:WINDIR "Resources\Ease of Access Themes\$filename"
  if (-not (Test-Path -LiteralPath $themeFile)) { throw "Installed Windows contrast theme is missing: $themeFile" }
  $paletteColors = @{}
  $inColors = $false
  foreach ($line in (Get-Content -LiteralPath $themeFile)) {
    if ($line -match '^\s*\[(.+)\]\s*$') { $inColors = $Matches[1] -eq 'Control Panel\Colors'; continue }
    if ($inColors -and $line -match '^\s*([^=]+)\s*=\s*(\d+)\s+(\d+)\s+(\d+)\s*$') {
      $paletteColors[$Matches[1].Trim()] = [uint32]([int]$Matches[2] -bor ([int]$Matches[3] -shl 8) -bor ([int]$Matches[4] -shl 16))
    }
  }
  foreach ($key in @('Window','WindowText','ButtonFace','ButtonText','Hilight','HilightText')) {
    if (-not $paletteColors.ContainsKey($key)) { throw "Installed theme does not define $key" }
  }
  Trace-ContrastPhase 'enabling high contrast through SystemParametersInfo'
  [HighContrastSettings]::Set([uint32]($original.flags -bor 1), [string]$original.scheme)
  Trace-ContrastPhase 'SystemParametersInfo returned'
  $names = @($colorIndices.Keys | Where-Object { $paletteColors.ContainsKey($_) })
  $indices = @($names | ForEach-Object { $colorIndices[$_] })
  $colors = @($names | ForEach-Object { $paletteColors[$_] })
  Set-SettledColors ([uint32]($original.flags -bor 1)) $indices $colors
  foreach ($name in $names) {
    if ([HighContrastSettings]::GetSysColor($colorIndices[$name]) -ne $paletteColors[$name]) {
      throw "Windows did not apply $name from $filename"
    }
  }
  $active = [HighContrastSettings]::Read()
  if (($active.Flags -band 1) -ne 1) { throw 'Windows high contrast mode did not activate' }
  Trace-ContrastPhase 'parking the pointer in the screen corner'
  [HighContrastSettings]::ParkCursor()
  [ordered]@{
    active = $true; palette = $Palette; themeFile = $filename
    window = $paletteColors['Window']; windowText = $paletteColors['WindowText']
  } | ConvertTo-Json -Compress
} catch {
  # The caller and the workflow's always-running cleanup both use Restore. Keep
  # the saved state here so either can recover even after a failed Apply.
  throw
}
