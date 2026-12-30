#!/usr/bin/env bash
# Packs addon/ into dist/automatio-mail.xpi.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p dist
(cd addon && zip -qrX -FS ../dist/automatio-mail.xpi .)
echo dist/automatio-mail.xpi
