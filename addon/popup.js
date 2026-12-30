import { ASKS, buildGoal, runTask } from "./api.js";
import { readMail } from "./mail.js";

const $ = (selector) => document.querySelector(selector);
const buttons = () => document.querySelectorAll("button[data-ask], #ask");
let message;

async function currentMessage() {
  // ?message=<id> opens this page for one message in a tab of its own.
  const id = Number(new URLSearchParams(location.search).get("message"));
  if (id) return messenger.messages.get(id);
  const [tab] = await messenger.tabs.query({ active: true, currentWindow: true });
  const shown = await messenger.messageDisplay.getDisplayedMessages(tab.id);
  return (shown.messages ?? shown)[0];
}

async function run(ask) {
  const { apiKey } = await messenger.storage.local.get("apiKey");
  if (!apiKey) {
    $("#state").textContent = "Add your Automatio API key first.";
    await messenger.runtime.openOptionsPage();
    return;
  }
  for (const button of buttons()) button.disabled = true;
  for (const id of ["#result", "#copy", "#use"]) $(id).hidden = true;
  $("#state").textContent = "Working... keep this window open.";
  try {
    message = await currentMessage();
    if (!message) throw new Error("Open a message first.");
    const goal = buildGoal(ASKS[ask] ?? ask, await readMail(message));
    const text = await runTask(apiKey, goal, {
      onWait: (seconds) => ($("#state").textContent = `Working... ${seconds} s. Keep this window open.`),
    });
    $("#result").textContent = text || "Done.";
    $("#result").hidden = false;
    $("#copy").hidden = false;
    $("#use").hidden = ask !== "reply";
    $("#state").textContent = "";
  } catch (error) {
    $("#state").textContent = error.message;
  } finally {
    for (const button of buttons()) button.disabled = false;
  }
}

for (const button of document.querySelectorAll("button[data-ask]")) button.onclick = () => run(button.dataset.ask);
$("#ask").onclick = () => {
  const question = $("#question").value.trim();
  if (question) run(question + "\nAnswer about the email below.");
};
$("#copy").onclick = () => navigator.clipboard.writeText($("#result").textContent);
// Opens a compose window with the draft. Sending stays with you.
$("#use").onclick = () =>
  messenger.compose.beginReply(message.id, "replyToSender", {
    isPlainText: true,
    plainTextBody: $("#result").textContent,
  });
