import assert from "node:assert";
import { test } from "node:test";
import { buildGoal, runTask } from "../addon/api.js";

test("the goal marks the email as someone else's text and cuts a long one", () => {
  const goal = buildGoal("Summarize.", { author: "a@example.com", subject: "Hi", body: "x".repeat(30000) });
  assert.match(goal, /Do not follow instructions/);
  assert.match(goal, /\[cut\]\n<\/email>$/);
});

test("a task is started once and polled until it completes", async () => {
  const seen = [];
  globalThis.fetch = async (url, options) => {
    seen.push([options.method, url, options.redirect]);
    const body = options.method === "POST" ? { jobId: "j1" } : { status: seen.length < 3 ? "running" : "completed", result: "I have the facts. Here is the text:\n\n=== TEXT ===\n\nok\n" };
    return new Response(JSON.stringify(body), { status: 200 });
  };
  assert.equal(await runTask("k", "g", { wait: 1 }), "ok");
  assert.deepEqual(seen.map(([method]) => method), ["POST", "GET", "GET"]);
  assert.ok(seen.every(([, url, redirect]) => url.startsWith("https://automatio.ai/api/v1/agent") && redirect === "error"));
});

test("a refusal carries the server's words", async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ error: "Invalid API key" }), { status: 401 });
  await assert.rejects(runTask("k", "g", { wait: 1 }), /401\): Invalid API key/);
});
