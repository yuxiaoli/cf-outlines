# Shell Environment

| Property | Value |
| --- | --- |
| OS | Microsoft Windows 11 Pro |
| Shell | PowerShell (Windows PowerShell) |
| Shell version | 5.1.26100.8655 |
| Home directory | `%USERPROFILE%` (e.g. `C:\Users\<user>`) |
| Node.js | v25.1.0 |
| npm | 11.6.2 |

## Print `$PATH`

PowerShell exposes the PATH via the `$env:PATH` variable. To print each entry on its own line:

```powershell
$env:PATH -split ';'
```

To print the raw PATH string:

```powershell
$env:PATH
```

## Notes

- Chain commands with `;` (the `&&` operator is not supported in PowerShell 5.1).
- Use `curl.exe` for web requests (`curl` is an alias for `Invoke-WebRequest`).
- Access environment variables via `$env:VAR_NAME`; set them via `$env:VAR_NAME = "value"`.
- Delete files/dirs with `Remove-Item -Recurse -Force`.
