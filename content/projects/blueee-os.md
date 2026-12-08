---
title: 'BlueeeOS,  An Introduction to crafting your own operating system'
description: >-
  Get introduced to Blueee OS and the process of crafting own operating system,
  from generating custom bootc images and ISOs
date: '2026-12-05T18:35:18Z'
draft: false
slug: blueee-os
taxonomies:
  tags:
    - linux
    - blue-build
    - ci/cd
---
Whilst containerizing is increasingly common, why not containerize every application, including the operating system? This leads to a revolutionary approach for both software and systems. If you have explored cloud native technology, you may have encountered bootc and ostree.

### What is bootc?

Bootc enables a radically different method of interacting with computer systems. Rather than starting containers on top of a host, you boot directly into a container. As a result, the system is immutable and does not allow for modification of the root directory (/). Despite this seeming to be restrictive, it offers many good advantages relating to security, consistency, and reliability.

### Why have an immutable, containerized OS?

Compared to more conventional OS’s, a bootc OS has very few avenues for erroneous behavior. Although it is possible to break your system, there is no need to panic. In fact, your system behaves as though it is under version control.

Easy updates: Whilst you continue to use your system, updates are automatically fetched and extracted from the update source. Again whilst you are still using your system, the update is applied. Updates are either successfully implemented or fully undone – there is no partial success.
Simple rollback: Should an update or indeed a regression prove to be unsuitable, simply reboot your machine to return to the last good version. Full system operation resumes instantly.

Excellent supporting tools and examples exist for bootc. One such example is BlueBuild, which boasts an impressive community. Since your OS can be treated like a container, it can be tailored, and subsequently both constructed and shared through a typical container registry.

Producing and Sharing Your Own ISO’s  
Whilst it is relatively simple to create your own container image, how can you then utilize it on bare metal? Unfortunately, container images cannot be directly deployed to a fresh system.  
One approach would be to deploy a base OS such as Fedora CoreOS and then rebase this to your bespoke image. However, why go to the effort of devising recipes to adapt a base OS, when you could easily source-code a brand new, pristine system?  
Using BlueBuild, you can even self-produce ISO’s (via `bluebuild generate-iso`). Nonetheless, the local resources needed to produce these are quite intensive. Whilst it makes sense to utilize GitHub Actions to perform this task, there is an issue. Currently, GitHub Actions only permits the sharing of artifacts of up to 2GB in size. Often, however, OS ISO’s greatly exceed this.

![Maximum GitHub Actions artefact size](https://i.ibb.co/0p4PkZKF/image.png "Maximum GitHub Actions artefact size")

Indeed, on average, those produced in this project are 5-6  gigabytes in size. Consequently, they are far too big to be shared via standard GitHub Actions artifacts.

![Example ISO size](https://i.ibb.co/Z1vLMRrM/image.png "Example ISO size")

How to Share Large Files – GoFile.io  
Alongside object stores such as AWS S3, other ways exist to store data. However, the costs incurred by data transfer in and out of these services can swiftly become substantial. Clearly, it is neither cost-effective nor advisable to pay extra for a personal project. Fortunately, services such as GoFile.io offer an outstanding 'set it and forget it' option for efficiently sharing large files.

![GoFile file management](https://i.ibb.co/dsX58gsQ/image.png "GoFile file management")

![Latest GoFile upload](https://i.ibb.co/YTLxw7Tv/image.png "Latest GoFile upload")

Please be kind to GitHub Actions runners. The ISO production process is resource intensive.

![GitHub Actions Workflow Run](https://i.ibb.co/LD573nDr/Screenshot-2026-09-25-at-00-53-54-Workflow-runs-Pratyay360-blueee-os.png "GitHub Actions Workflow Run")

![Monthly cost](https://i.ibb.co/hxmz3BCV/image.png "Monthly cost")

The GitHub repository utilized to produce these ISO’s can be found here: [Pratyay360/blueee-os](https://github.com/Pratyay360/blueee-os)  
Requirements  
Assuming that you already have a CI pipeline to produce bootc container images (based on the BlueBuild workshop), this document continues at the point where your image production is functioning.  
Popular upstream base image registries are shown below:


| Distribution  | Base Image Registry    |
| :------------- | :---------------------- |
| Fedora        | fedora-ostree-desktops |
| AlmaLinux     | almalinuxorg           |
| CentOS Stream | centos-bootc           |
| RHEL          | rhel-bootc             |


Configuring GoFile

1. Register for an account on [gofile.io](https://gofile.io).
2. Access your account settings and create an API Key.
3. Add this API Key to your GitHub Repository Secrets. Label it GOFILE\_TOKEN.
4. Optionally, also add your Account ID to your GitHub Repository Secrets. Label this GOFILE\_ACCOUNT\_ID.
 
   ![Overview of GoFile storage](https://i.ibb.co/dsX58gsQ/image.png "Overview of GoFile storage")

    
   ![Adding secrets to GitHub](https://i.ibb.co/YTLxw7Tv/image.png "Adding secrets to GitHub")

### Automation Scripts

Various bash scripts are used in the workflow and are saved in the `.github/scripts/` directory. This ensures that the GitHub Actions remains uncluttered and is easily managed.

```bash
.github/scripts/
├── common.sh
├── extract-image-name.sh
├── generate-iso.sh
├── install-toolchain.sh
├── upload.sh
├── view-upload.sh
└── write-job-summary.sh
```

1. common.sh



```bash
#!/usr/bin/env bash
set -euo pipefail
log() { printf '%s\n' "$1"; }
warn() { printf '::warning::%s\n' "$1"; }
error() { printf '::error::%s\n' "$1" >&2; }
die() {
    error "$1"
    exit 1
}
require_env() {
    local name
    for name in "$@"; do
        [[ -n "${!name:-}" ]] || die "Missing required environment variable: $name"
    done
}
github_output() {
    if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
        printf '%s\n' "$1" >> "$GITHUB_OUTPUT"
    else
        log "[output] $1"
    fi
}
step_summary() {
    if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
        printf '%s\n' "$1" >> "$GITHUB_STEP_SUMMARY"
    else
        log "$1"
    fi
}
```

2. install-toolchain.sh  
 Installs relevant software and the Blue Build CLI onto a GitHub Actions runner.

```bash
#!/usr/bin/env bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"
log "Ensuring base dependencies are installed..."
sudo apt-get update
sudo apt-get install -y podman jq curl python3
log "Installing BlueBuild CLI..."
curl -fsSL https://raw.githubusercontent.com/blue-build/cli/main/install.sh | sh
log "Toolchain installation complete."
```

3. extract-image-name.sh
 Extracts a short image name from a complete image identifier.

```bash
#!/usr/bin/env bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"
require_env IMAGE
BASENAME="${IMAGE##/}"
NAME="${BASENAME%:}"
[[ -n "$NAME" ]] || die "Could not derive a name from IMAGE=$IMAGE"
log "Image: $IMAGE -> name: $NAME"
github_output "name=$NAME"
```

4. generate-iso.sh
 Produces an ISO for a published container image. Output is standardized.

{% raw %}

```bash
#!/usr/bin/env bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"
require_env IMAGE NAME
OUTPUT_DIR="${OUTPUT_DIR:-$(pwd)/output}"
mkdir -p "$OUTPUT_DIR"
OUTPUT_DIR="$(cd "$OUTPUT_DIR" && pwd)"
ISO_PATH="$OUTPUT_DIR/${NAME}.iso"
log "Generating ISO: image=$IMAGE name=$NAME output=$OUTPUT_DIR"
for tag in latest v1.4.0; do
    if ! podman pull "ghcr.io/jasonn3/build-container-installer:${tag}"; then
        warn "Warm-up pull of ${tag} failed; continuing."
    fi
done
if ! bluebuild generate-iso --iso-name "${NAME}.iso" --output-dir "$OUTPUT_DIR" image "$IMAGE"; then
    warn "bluebuild generate-iso failed; retrying once with VERSION=42 (lorax fallback)."
    VERSION=42 bluebuild generate-iso --iso-name "${NAME}.iso" --output-dir "$OUTPUT_DIR" image "$IMAGE"
fi
if [[ ! -f "$ISO_PATH" ]]; then
    mapfile -t candidates < <(find "$OUTPUT_DIR" -maxdepth 3 -type f -name '*.iso' | sort)
    if [[ ${#candidates[@]} -gt 0 ]]; then
        log "Expected $ISO_PATH; promoting ${candidates[0]} instead."
        cp -v "${candidates[0]}" "$ISO_PATH"
    fi
fi
[[ -f "$ISO_PATH" ]] || die "ISO not found at $ISO_PATH"
ls -lh "$ISO_PATH"
github_output "iso-output-path=$ISO_PATH"
```

{% endraw %}

5. upload.sh
 Transmits the ISO to GoFile. It also generates both a download and a QR code link.

```bash
# shelll
#!/usr/bin/env bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"
require_env FILE NAME IMAGE
[[ -f "$FILE" ]] || die "ISO file not found: $FILE"
response_url() {
local url
url="$(printf '%s' "$1" | jq -r '.data.downloadPage // .data.directLink // empty' 2>/dev/null || true)"
if [[ -n "$url" && "$url" != "null" ]]; then
printf '%s' "$url"
fi
return 0
}
TOKEN="${GOFILE_TOKEN:-${TOKEN:-}}"
log "Uploading $FILE ($(du -h "$FILE" | cut -f1)) to GoFile..."
RESPONSE=""
if [[ -n "$TOKEN" ]]; then
RESPONSE="$(curl -sS --fail-with-body -X POST -F "file=@$FILE" -F "token=$TOKEN" \
https://upload.gofile.io/uploadFile 2>&1)" || RESPONSE=""
if [[ -z "$(response_url "$RESPONSE")" ]]; then
RESPONSE="$(curl -sS --fail-with-body -X POST -F "file=@$FILE" \
-H "Authorization: Bearer $TOKEN" https://upload.gofile.io/uploadFile 2>&1)" || RESPONSE=""
fi
fi
if [[ -z "$(response_url "$RESPONSE")" ]]; then
RESPONSE="$(curl -sS --fail-with-body -X POST -F "file=@$FILE" \
https://upload.gofile.io/uploadFile 2>&1)" || RESPONSE=""
fi
log "GoFile response: $RESPONSE"
URL="$(response_url "$RESPONSE")"
[[ -n "$URL" ]] || die "Could not parse a download URL from the GoFile response."
QR_DATA="$(python3 -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=""))' "$URL")"
QRCODE="https://api.qrserver.com/v1/create-qr-code/?size=256x256&data=${QR_DATA}"
github_output "url=$URL"
github_output "qrcode=$QRCODE"
log "GoFile URL: $URL"
log "GoFile QR:  $QRCODE"
```

6. view-upload.sh and write-job-summary.sh
 These scripts facilitate the presentation of results. This allows for easy visualization of outcomes in both the GitHub Actions log and on the Job Summary page.

```bash
# view-upload.sh
#!/usr/bin/env bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"
require_env ISO_FILE URL QRCODE
log "=========================================================="
log "✅ ISO Build & Upload Complete!"
log "----------------------------------------------------------"
log "📦 File:     $ISO_FILE"
log "🔗 Download: $URL"
log "📱 QR Code:  $QRCODE"
log "=========================================================="
```

```bash
# write-job-summary.sh
#!/usr/bin/env bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"
require_env NAME IMAGE URL QRCODE
step_summary "### ✅ ISO Build Successful: \`${NAME}\`"
step_summary "- Source Image: \`${IMAGE}\`"
step_summary "- Download URL: [Click here to download ISO](${URL})"
step_summary "- QR Code for Quick Access:"
step_summary "![QR Code](${QRCODE})"
step_summary ""
step_summary "---"
```

## GitHub Actions Workflow

Ultimately, the workflow is defined in iso-action.yaml. It is activated post completion of a primary blue build workflow. Subsequently, it constructs ISO's for a range of images (within a matrix), and shares them.

{% raw %}

```yaml
name: Build ISO and Upload
on:
workflow_run:
workflows: ["bluebuild"]
types:
  - completed
workflow_dispatch:
concurrency:
group: iso-build-${{ github.ref || github.run_id }}
cancel-in-progress: false
env:
BLUEBUILD_VERSION: "0.9.42"
jobs:
iso:
name: Build ISO
runs-on: ubuntu-latest
permissions:
contents: write
packages: write
strategy:
fail-fast: false
matrix:
images:
  - quay.io/pratyay360/catchy-kinoite:latest
  - quay.io/pratyay360/catchy-silverblue:latest
  - quay.io/pratyay360/catchy-sway:44
  - quay.io/pratyay360/catchy-cosmic:latest
steps:
  - name: Checkout repository
    uses: actions/checkout@main
  - name: Install toolchain
    run: ./.github/scripts/install-toolchain.sh
  - name: Extract image name
    id: recipe
    env:
      IMAGE: ${{ matrix.images }}
    run: ./.github/scripts/extract-image-name.sh
  - name: Generate ISO from published image
    id: generate-iso
    env:
      IMAGE: ${{ matrix.images }}
      NAME: ${{ steps.recipe.outputs.name }}
    run: ./.github/scripts/generate-iso.sh
  - name: Upload ISO to GoFile
    id: gofile
    env:
      FILE: ${{ steps.generate-iso.outputs.iso-output-path }}
      IMAGE: ${{ matrix.images }}
      NAME: ${{ steps.recipe.outputs.name }}
      GOFILE_TOKEN: ${{ secrets.GOFILE_TOKEN }}
    run: ./.github/scripts/upload.sh
  - name: View URL and QR Code
    if: always()
    env:
      ISO_FILE: ${{ steps.generate-iso.outputs.iso-output-path }}
      URL: ${{ steps.gofile.outputs.url }}
      QRCODE: ${{ steps.gofile.outputs.qrcode }}
    run: ./.github/scripts/view-upload.sh
  - name: Add job step summary
    if: always()
    env:
      NAME: ${{ steps.recipe.outputs.name }}
      IMAGE: ${{ matrix.images }}
      URL: ${{ steps.gofile.outputs.url }}
      QRCODE: ${{ steps.gofile.outputs.qrcode }}
    run: ./.github/scripts/write-job-summary.sh
```

{% endraw %}

Outcome
Post-execution of the workflow, your GitHub Actions Summary page will display elegantly. Alongside this, a QR code will be presented, enabling effortless mobile sharing.

![QR codes for ISO](https://i.ibb.co/gbzYqYSC/image.png "QR codes for ISO")
