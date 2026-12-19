import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";

const root = "http://127.0.0.1:" + (process.env.NYAYA_TEST_PORT || "8086") + "/api/";
const suffix = randomUUID();
const email = "nyaya-test-" + suffix + "@example.invalid";
const other = "second-" + email;
const password = randomUUID();
const db = (sql) =>
  execFileSync(
    (process.env.NYAYA_PG_BIN || "C:/Program Files/PostgreSQL/19/bin") + "/psql.exe",
    [
      "-X",
      "-w",
      "-h",
      "127.0.0.1",
      "-p",
      "55432",
      "-U",
      "nyaya_app",
      "-d",
      "nyaya",
      "-Atc",
      sql,
    ],
    {
      encoding: "utf8",
      env: { ...process.env, PGPASSWORD: process.env.NYAYA_DB_PASSWORD },
    },
  ).trim();
function client() {
  let cookie = "";
  return async (path, body, status = 200, method = body ? "POST" : "GET") => {
    const r = await fetch(root + path, {
      method,
      headers: { "Content-Type": "application/json", "X-Nyaya": "1", cookie },
      body: JSON.stringify(body),
    });
    const set = r.headers
      .getSetCookie()
      .findLast((s) => s.startsWith("nyaya_sid="));
    if (set) cookie = set.split(";")[0];
    assert.equal(r.status, status, path);
    return r.json();
  };
}
assert.equal(db("select current_database()"), "nyaya");
const a = client(),
  b = client(),
  fresh = client();
const user = { name: "E2E verification", email, password };
try {
  const { recovery } = await a("register", user);
  assert.ok(recovery);
  await b("register", user, 409);
  await b("login", { email, password: randomUUID() }, 401);
  await b("register", { ...user, email: other });
  assert.equal((await a("me")).role, "citizen");
  console.log("PASS registration, unique email, login rejection, session");
  const accountsOnly = process.argv.includes("--accounts-only");
  const ans = await a("chat", {
    message: accountsOnly ? "Someone is attacking me right now" :
      "What does BNSS 179 say about a woman witness going to a police station?",
    save: true,
    language: "en",
  });
  assert.ok(ans.id);
  if (accountsOnly) assert.ok(ans.route==="safety" && ans.reply.includes("112"));
  else assert.ok(ans.reply.includes("BNSS-179") && ans.reply.includes("#page=55"));
  const path = "chats/" + ans.id;
  assert.equal((await a(path)).length, 2);
  await b(path, undefined, 404);
  await b(path, undefined, 404, "DELETE");
  await a(path, { title: "Saved" }, 200, "PATCH");
  assert.equal((await a("chats"))[0].title, "Saved");
  assert.deepEqual(await b("chats"), []);
  console.log("PASS", accountsOnly ? "emergency" : "cited", "chat, save, read, rename, ownership checks");
  const newer = randomUUID();
  const reset = await fresh("forgot", { email, password: newer, recovery });
  assert.notEqual(reset.recovery, recovery);
  await a("me", undefined, 401);
  await a("forgot", { email, password, recovery }, 400);
  await fresh("logout", {});
  await fresh("login", { email, password }, 401);
  await fresh("login", { email, password: newer, remember: true });
  assert.equal((await fresh(path)).length, 2);
  await fresh(path, undefined, 200, "DELETE");
  assert.equal(
    db("select count(*) from messages where chat='" + ans.id + "'"),
    "0",
  );
  await fresh("logout", {});
  assert.deepEqual(await fresh("me"), {});
  console.log(
    "PASS password reset, recovery rotation, session revocation, re-login, deletion and logout",
  );
  const guest = await fresh("chat", {
    message: "I am in immediate danger",
    save: true,
    language: "te",
  });
  assert.ok(guest.reply.includes("112") && !guest.id);
  await fresh("chats", undefined, 401);
  console.log("PASS Telugu emergency response, guest privacy");
} finally {
  db(
    "delete from accounts where name='E2E verification' and email in ('" +
      email +
      "','" +
      other +
      "')",
  );
}
