---
title: kz
description: kz, the Management API as commands, is in a closed beta.
pagefind: false
head:
  - tag: meta
    attrs:
      name: robots
      content: noindex
banner:
  content: The APIs and kz are in <strong>beta</strong> and can change without notice. To join, read <a href="/api/join-the-beta/">Join the beta</a>.
---

kz is the [Management API](/api/management/) as commands, for a terminal or a script. It is in a closed beta: to use it, [join the beta](/api/join-the-beta/).

## Update

If you are in the beta, update kz with:

| Machine | Update |
| :--- | :--- |
| macOS, Apple silicon | `brew upgrade kz` |
| Linux, x64 or arm64 | `sudo apt-get update && sudo apt-get install --only-upgrade kz` |
| Windows, x64 | `scoop update`, then `scoop update kz` |

On a Windows machine without Scoop, download the archive and unpack it. Replace `X.Y.Z` with the version you want:

```powershell
$version = "X.Y.Z"
$url = "https://artifactregistry.googleapis.com/download/v1/projects/ticketing-shared/locations/europe-west2/repositories/binaries-public/files/kz:${version}:kz-${version}-win-x64.zip:download?alt=media"
Invoke-WebRequest $url -OutFile kz.zip
Expand-Archive kz.zip -DestinationPath "$env:LOCALAPPDATA\Programs\kz" -Force
# then add %LOCALAPPDATA%\Programs\kz to your PATH
```

Once a day kz checks that it is as new as the platform, and tells you how to update when it is not.
