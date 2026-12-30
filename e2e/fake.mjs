// Stands in for Automatio and collects what the test reports.
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";

const got = {};
const goals = [];
const finish = (code) => {
  console.log(JSON.stringify({ got, goals }, null, 1));
  process.exit(code);
};

createServer(async (request, response) => {
  let body = "";
  for await (const chunk of request) body += chunk;
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  if (request.method === "OPTIONS") return response.end();
  const send = (value) => response.end(JSON.stringify(value));
  if (request.url === "/report") {
    const { name, data } = JSON.parse(body);
    if (name === "shot") execFileSync("import", ["-window", "root", `work/${data}.png`]);
    else got[name] = data;
    send({});
    if (name === "error") finish(1);
    if (name === "done") {
      const ok =
        got.summary === "Ana asks for the report before Friday." &&
        got.reply === "Hi Ana, I will send it on Thursday." &&
        got.compose.body.includes(got.reply) &&
        got.compose.subject.includes("Meeting on Friday") &&
        goals.length === 2 &&
        goals.every((goal) => goal.includes("send the report before the meeting") && goal.includes("ana@example.com"));
      console.log(ok ? "OK: summary, draft and reply window worked inside Thunderbird" : "WRONG RESULT");
      finish(ok ? 0 : 1);
    }
    return;
  }
  if (request.url === "/api/v1/agent") {
    goals.push(JSON.parse(body).goal);
    return send({ jobId: String(goals.length - 1) });
  }
  const reply = goals[Number(request.url.split("/").pop())]?.startsWith("Write a reply");
  send({ status: "completed", result: reply ? "Hi Ana, I will send it on Thursday." : "Ana asks for the report before Friday." });
}).listen(8765);

setTimeout(() => finish(1), 150000);
