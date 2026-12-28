$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$version = (Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $root 'package.json') | ConvertFrom-Json).version
$folder = (Resolve-Path -LiteralPath (Join-Path $env:LOCALAPPDATA "StormGambitOpen\$version\StormGambitOpen-win32-x64")).Path
$exe = Join-Path $folder '暴雨弈局开源版.exe'
$path = Join-Path $root "release\暴雨弈局开源版 $version.lnk"
if (-not (Test-Path -LiteralPath $exe -PathType Leaf)) { throw 'Missing client' }
# Use the wide-character COM interface. WScript.Shell can map a non-ASCII
# executable name to question marks on a Windows host with a Western locale.
if (-not ('StormGambitOpen.LocalShortcut' -as [type])) {
Add-Type -TypeDefinition @"
using System;
using System.Text;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
namespace StormGambitOpen {
  [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown),
   Guid("000214F9-0000-0000-C000-000000000046")]
  interface ILinkW {
    void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder result, int count, IntPtr data, uint flags);
    void GetIDList(out IntPtr id);
    void SetIDList(IntPtr id);
    void GetDescription(IntPtr text, int count);
    void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string text);
    void GetWorkingDirectory(IntPtr text, int count);
    void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string path);
    void GetArguments(IntPtr text, int count);
    void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string args);
    void GetHotkey(out short key);
    void SetHotkey(short key);
    void GetShowCmd(out int cmd);
    void SetShowCmd(int cmd);
    void GetIconLocation(IntPtr text, int count, out int index);
    void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string file, int index);
    void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string file, int flags);
    void Resolve(IntPtr handle, uint flags);
    void SetPath([MarshalAs(UnmanagedType.LPWStr)] string file);
  }
  public static class LocalShortcut {
    static ILinkW Create() {
      return (ILinkW)Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("00021401-0000-0000-C000-000000000046")));
    }
    public static string Write(string exe, string path,string title) {
      var link = Create();
      link.SetPath(exe);
      link.SetDescription(title);
      link.SetWorkingDirectory(System.IO.Path.GetDirectoryName(exe));
      link.SetIconLocation(exe,0);
      ((IPersistFile)link).Save(path,true);
      var check=Create();
      ((IPersistFile)check).Load(path,0);
      var result=new StringBuilder(1024);
      check.GetPath(result,result.Capacity,IntPtr.Zero,0);
      return result.ToString();
    }
  }
}
"@
}
$target = [StormGambitOpen.LocalShortcut]::Write($exe,$path,('暴雨弈局开源版 ' + $version + '  本机试玩'))
if ($target -ne $exe) { throw 'Invalid launcher target' }
Write-Output $target
