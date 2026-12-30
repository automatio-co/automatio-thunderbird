import { call } from "./api.js";

const input = document.querySelector("#key");
const state = document.querySelector("#state");

messenger.storage.local.get("apiKey").then(({ apiKey }) => {
  if (apiKey) state.textContent = "A key is saved. Paste a new one to replace it.";
});

document.querySelector("form").onsubmit = async (event) => {
  event.preventDefault();
  const apiKey = input.value.trim();
  if (!apiKey) {
    await messenger.storage.local.remove("apiKey");
    state.textContent = "The key is removed.";
    return;
  }
  state.textContent = "Checking...";
  try {
    await call(apiKey, "GET", "/me");
    await messenger.storage.local.set({ apiKey });
    input.value = "";
    state.textContent = "Saved.";
  } catch (error) {
    state.textContent = error.message;
  }
};
