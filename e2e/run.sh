#!/usr/bin/env bash
# Installs a test copy of the add-on into a new profile of a real Thunderbird and drives it.
# Argument: the download product, thunderbird-latest-ssl or thunderbird-esr-latest-ssl.
set -euo pipefail
cd "$(dirname "$0")/.."
product=${1:-thunderbird-latest-ssl}
mkdir -p work/profile/extensions work/ext
case $product in
  https://*) url=$product ;;
  *) url="https://download.mozilla.org/?product=$product&os=linux64&lang=en-US" ;;
esac
curl -fsSL "$url" -o work/tb.tar.xz
tar -xf work/tb.tar.xz -C work
cp -r addon/. work/ext/
cp e2e/e2e.js work/ext/
sed -i 's#https://automatio.ai/api/v1#http://127.0.0.1:8765/api/v1#' work/ext/api.js
node -e '
const fs = require("fs");
const manifest = JSON.parse(fs.readFileSync("work/ext/manifest.json"));
manifest.permissions.push("accountsRead", "accountsFolders", "messagesImport", "tabs");
manifest.host_permissions = ["http://127.0.0.1/*"];
manifest.background = { scripts: ["e2e.js"], type: "module" };
manifest.content_security_policy = { extension_pages: "script-src '\''self'\'';" };
fs.writeFileSync("work/ext/manifest.json", JSON.stringify(manifest));
'
(cd work/ext && zip -qr ../profile/extensions/mail@automatio.ai.xpi .)
cat > work/profile/user.js <<'PREFS'
user_pref("xpinstall.signatures.required", false);
user_pref("extensions.autoDisableScopes", 0);
user_pref("extensions.startupScanScopes", 15);
user_pref("mail.provider.suppress_dialog_on_startup", true);
user_pref("mail.shell.checkDefaultClient", false);
user_pref("mail.spotlight.firstRunDone", true);
user_pref("mail.winsearch.firstRunDone", true);
user_pref("mail.accountmanager.accounts", "account1");
user_pref("mail.accountmanager.defaultaccount", "account1");
user_pref("mail.accountmanager.localfoldersserver", "server1");
user_pref("mail.account.account1.server", "server1");
user_pref("mail.account.account1.identities", "id1");
user_pref("mail.server.server1.type", "none");
user_pref("mail.server.server1.name", "Local Folders");
user_pref("mail.server.server1.hostname", "Local Folders");
user_pref("mail.server.server1.userName", "nobody");
user_pref("mail.identity.id1.useremail", "reader@example.com");
user_pref("mail.identity.id1.fullName", "Reader");
user_pref("mail.identity.id1.valid", true);
PREFS
# The server takes screenshots, so it runs on the same virtual screen as Thunderbird.
xvfb-run -a -s "-screen 0 1280x800x24" bash -c '
  node e2e/fake.mjs &
  server=$!
  sleep 1
  work/thunderbird/thunderbird --no-remote --profile "$PWD/work/profile" > work/tb.log 2>&1 &
  app=$!
  code=0
  wait $server || code=$?
  kill $app || true
  exit $code
'
