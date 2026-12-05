import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";

let server, base;
before(async () => {
  const probe = createServer().listen(0, "127.0.0.1");
  await once(probe, "listening");
  const { port } = probe.address();
  await new Promise(resolve => probe.close(resolve));
  base = "http://127.0.0.1:" + port;
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    env: { ...process.env, LIVE_JOBS: "false", JOBPILOT_DATA_DIR: dir, ADMIN_WORKSPACE_ID: "", GMAIL_CLIENT_ID: "" },
    stdio: "inherit"
  });
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) break;
    if (await fetch(base).then(r => r.ok).catch(() => false)) { first = await session(); second = await session(); return; }
    await wait(150);
  }
  throw new Error("Build first with npm run build.");
});
after(async () => { if (server && server.exitCode === null) { server.kill(); await once(server,"exit"); } rmSync(dir,{recursive:true,force:true}); });

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const dir = mkdtempSync(join(tmpdir(), "jobpilot-test-"));
const session = async () => (await fetch(base)).headers.get("set-cookie").split(";")[0];
let first, second;
function api(path, body, cookie = first, method = body ? "POST" : "GET", origin = base) {
  const headers = { cookie, origin, "oai-authenticated-user-email": "spoof@example.invalid" };
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }
  return fetch(base + "/api/" + path, { headers, method, body });
}

test("requires an active browser session", async () => {
  assert.equal((await api("session", undefined, "")).status, 401);
  assert.notEqual(first, second);
});
test("ignores spoofed identity headers", async () => {
  assert.equal((await api("admin/cvs")).status, 403);
  assert.notEqual((await (await api("session")).json()).workspaceId, (await (await api("session", undefined, second)).json()).workspaceId);
});
test("rejects cross-origin changes", async () => {
  assert.equal((await api("suggestions", {}, first, "POST", "https://example.org")).status, 403);
});
test("loads the dashboard endpoints without provider credentials", async () => {
  for (const path of ["jobs","cvs","applications","suggestions","email/settings","email/messages","application-queue"]) {
    const res = await api(path);
    assert.equal(res.status, 200, path);
    assert.match(res.headers.get("cache-control"), /no-store/);
  }
});
test("rejects unsupported files", async () => {
  const data = new FormData();
  data.set("file", new File(["test"], "invalid.exe"));
  assert.equal((await api("cvs", data)).status, 415);
});
test("extracts skills without retaining CV contents and checks ownership", async () => {
  const data = new FormData();
  data.set("file", new File(["Synthetic-test-marker React TypeScript developer with project experience in HTML CSS and Node.js web applications."], "example.txt", {type:"text/plain"}));
  const response = await api("cvs", data);
  assert.equal(response.status, 201);
  const {cv} = await response.json();
  assert.ok(cv.skills.includes("React"));
  assert.equal(cv.shareWithAdmin, false);
  assert.deepEqual((await (await api("cvs", undefined, second)).json()).cvs, []);
  assert.equal((await api("cvs", {id:cv.id,shareWithAdmin:true}, second,"PATCH")).status,404);
  const db = new DatabaseSync(join(dir,"jobpilot.sqlite"), {readOnly:true});
  assert.equal(db.prepare("SELECT raw_text FROM cv_documents").get().raw_text,"");
  db.close();
});
test("isolates saved suggestions", async () => {
  const value = {suggestionId:"skills",decision:"accepted"};
  assert.equal((await api("suggestions", value)).status,200);
  assert.deepEqual((await (await api("suggestions", undefined, second)).json()).decisions,{});
});
test("tracks a role once per workspace", async () => {
  const job = {jobId:"example",jobTitle:"Developer",company:"Example"};
  assert.equal((await api("applications",job)).status,201);
  assert.equal((await (await api("applications",job)).json()).duplicate,true);
});
test("limits manual imports to LinkedIn HTTPS job links", async () => {
  for (const url of ["http://linkedin.com/jobs/view/1","https://linkedin.com.example.org/jobs/view/1"]) {
    assert.equal((await api("application-queue",{action:"import_linkedin",url})).status,400);
  }
});
test("requires explicit approval and blocks other sessions", async () => {
  const res = await api("application-queue",{action:"import_linkedin",url:"https://www.linkedin.com/jobs/view/1234"});
  assert.equal(res.status,201);
  const ids = [(await res.json()).items[0].id];
  assert.equal((await api("application-queue",{action:"approve",ids})).status,400);
  assert.equal((await api("application-queue",{action:"approve",ids,consent:true},second)).status,403);
  assert.equal((await api("application-queue",{action:"approve",ids,consent:true})).status,200);
});
test("keeps OAuth disabled without credentials", async () => {
  assert.equal((await api("email/connect",{provider:"gmail"})).status,409);
});
