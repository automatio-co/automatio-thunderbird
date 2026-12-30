// Added to a test copy of the add-on only. Drives the real pages inside Thunderbird.
const SERVER = "http://127.0.0.1:8765";
const report = (name, data) => fetch(SERVER + "/report", { method: "POST", body: JSON.stringify({ name, data }) });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(what, check) {
  for (let i = 0; i < 100; i++) {
    const value = await check();
    if (value) return value;
    await sleep(300);
  }
  throw new Error("timed out: " + what);
}

const EML = [
  "From: Ana Example <ana@example.com>",
  "To: Automatio <reader@example.com>",
  "Subject: Meeting on Friday",
  "Date: Fri, 04 Dec 2026 10:00:00 +0000",
  "Message-ID: <e2e-1@example.com>",
  "Content-Type: text/plain; charset=utf-8",
  "",
  "Can you send the report before the meeting on Friday?",
  "",
].join("\r\n");

async function main() {
  await sleep(5000);
  const [account] = await messenger.accounts.list();
  const folder = await messenger.folders.create(account.rootFolder.id, "Test");
  const header = await messenger.messages.import(new File([EML], "a.eml", { type: "message/rfc822" }), folder.id);
  await messenger.storage.local.set({ apiKey: "fake-key" });

  await messenger.tabs.create({ url: "popup.html?message=" + header.id });
  const page = await until("popup", () =>
    messenger.extension.getViews().find((view) => view.location.pathname === "/popup.html" && view.document.querySelector("#result"))
  );
  await sleep(1000);
  const $ = (selector) => page.document.querySelector(selector);
  for (const ask of ["summary", "reply"]) {
    $("#result").hidden = true;
    $(`[data-ask=${ask}]`).click();
    await until(ask, () => !$("#result").hidden);
    await report(ask, $("#result").textContent);
  }
  await report("shot", "popup");
  await sleep(2000);
  $("#use").click();
  const [tab] = await until("compose window", async () => {
    const windows = await messenger.windows.getAll({ populate: true, windowTypes: ["messageCompose"] });
    return windows[0]?.tabs;
  });
  await sleep(2000);
  const details = await messenger.compose.getComposeDetails(tab.id);
  await report("compose", { subject: details.subject, to: details.to, body: details.plainTextBody });
  await report("shot", "compose");
  await report("done", true);
}

main().catch((error) => report("error", String(error.stack || error)));
