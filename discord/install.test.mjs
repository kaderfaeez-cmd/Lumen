import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as bp from "./blueprint.mjs";
import { client, install, nextWeekly } from "./install.mjs";

const channels = bp.categories.flatMap((c) => c.channels);
const byKey = Object.fromEntries(channels.map((c) => [c.key, c]));
const roleKeys = new Set(bp.roles.map((r) => r.key));

test("blueprint respects Discord's limits and has no dangling references", async () => {
  for (const list of [channels.map((c) => c.key), channels.map((c) => c.name), [...bp.roles.map((r) => r.key)]])
    assert.equal(new Set(list).size, list.length, "duplicate");
  for (const c of channels) {
    assert.ok(c.name.length <= 100 && (c.topic ?? "").length <= (c.type === bp.STAGE ? 120 : 1024), c.name);
    assert.ok((c.tags ?? []).length <= 20 && (c.tags ?? []).every((t) => t.name.length <= 20), c.name);
    if (![bp.VOICE, bp.STAGE].includes(c.type)) assert.match(c.name, /^[^\sA-Z]+$/);
  }
  const { defaults, prompts } = bp.onboarding;
  assert.ok(defaults.length >= 7);
  assert.ok(defaults.filter((k) => byKey[k].type === bp.TEXT && !byKey[k].access).length >= 5);
  for (const p of prompts) {
    assert.ok(p.title.length <= 100);
    for (const o of p.options) {
      assert.ok(o.title.length <= 50 && o.description.length <= 100);
      assert.ok((o.roles ?? []).length + (o.channels ?? []).length > 0);
      (o.roles ?? []).forEach((r) => assert.ok(roleKeys.has(r), r));
      (o.channels ?? []).forEach((c) => assert.ok(byKey[c], c));
    }
  }
  for (const m of bp.messages) {
    assert.ok(byKey[m.channel] && m.title.length <= 256 && m.body.length <= 3500);
    for (const [, k] of m.body.matchAll(/\{#(\w+)\}/g)) assert.ok(byKey[k], k);
  }
  for (const a of bp.automod) assert.ok(a.block.length <= 150);
  for (const e of bp.emojis) assert.ok((await readFile(new URL(`./assets/${e}.png`, import.meta.url))).length < 256 * 1024);
});

test("every public channel is reachable from onboarding", () => {
  const reachable = new Set([...bp.onboarding.defaults, ...bp.onboarding.prompts.flatMap((p) => p.options.flatMap((o) => o.channels ?? []))]);
  const missing = channels.filter((c) => (!c.access || c.access === "readonly") && !reachable.has(c.key) && c.key !== bp.server.afkChannel);
  assert.deepEqual(missing.map((c) => c.name), []);
});

test("nextWeekly is in the future on the right weekday", () => {
  const friday = new Date("2026-12-25T20:00:00Z");
  assert.equal(nextWeekly({ weekday: 4, hour: 20 }, friday), "2027-01-01T20:00:00.000Z");
  assert.equal(nextWeekly({ weekday: 6, hour: 19 }, friday), "2026-12-27T19:00:00.000Z");
});

// A small in-memory stand-in for Discord, strict about the ordering rules that matter.
function fakeDiscord({ admin = true, rateLimitOnce = false, extraChannels = 1 } = {}) {
  let n = 1000, limited = false;
  const id = () => String(++n);
  const G = "100000000000000000";
  const db = {
    guild: { id: G, name: "test", owner_id: "7", features: [], verification_level: 0 },
    roles: [{ id: G, name: "@everyone", permissions: String(1n << 17n) }, { id: "50", name: "Builder", managed: true, permissions: admin ? "8" : "0" }],
    channels: Array.from({ length: extraChannels }, (_, i) => ({ id: id(), name: `general-${i}`, type: 0 })),
    messages: [], emojis: [], rules: [], events: [], onboarding: { prompts: [] }, writes: [],
  };
  const save = (list, body, extra = {}) => { const x = { id: id(), ...body, ...extra }; list.push(x); return x; };
  const patch = (list, key, body) => { const x = list.find((y) => y.id === key); assert.ok(x, `unknown ${key}`); return Object.assign(x, body); };
  function route(method, path, body) {
    const p = path.replace(/^\/guilds\/\d+/, "").split("?")[0];
    const last = p.split("/").at(-1);
    if (path === "/users/@me") return { id: "9" };
    if (path === `/guilds/${G}`) return method === "GET" ? { ...db.guild } : Object.assign(db.guild, body);
    if (p === "/members/9") return { roles: ["50"] };
    if (p.startsWith("/members/7/roles/")) return null;
    if (p === "/roles") return method === "GET" ? structuredClone(db.roles) : method === "POST" ? save(db.roles, body) : [];
    if (p.startsWith("/roles/")) return patch(db.roles, last, body);
    if (/^\/channels\/\d+\/messages/.test(p)) {
      const channel = p.split("/")[2];
      if (method === "GET") return db.messages.filter((m) => m.channel === channel);
      return method === "POST" ? save(db.messages, body, { channel, author: { id: "9" } }) : patch(db.messages, last, body);
    }
    if (p === "/channels") {
      if (method === "GET") return structuredClone(db.channels);
      if ([5, 13, 15, 16].includes(body.type)) assert.ok(db.guild.features.includes("COMMUNITY"), "needs Community first");
      body.permission_overwrites.forEach((o) => assert.ok(db.roles.some((r) => r.id === o.id)));
      return save(db.channels, body);
    }
    if (p.startsWith("/channels/")) return patch(db.channels, last, body);
    for (const [prefix, list] of [["/emojis", db.emojis], ["/auto-moderation/rules", db.rules], ["/scheduled-events", db.events]])
      if (p.startsWith(prefix)) return method === "GET" ? structuredClone(list) : method === "POST" ? save(list, body) : patch(list, last, body);
    if (p === "/onboarding") return method === "GET" ? db.onboarding : (db.onboarding = body);
    throw new Error(`unrouted ${method} ${path}`);
  }
  const fetchImpl = async (url, { method, body }) => {
    if (rateLimitOnce && !limited) { limited = true; return new Response('{"retry_after":0.01}', { status: 429 }); }
    const json = body instanceof FormData ? JSON.parse(body.get("payload_json")) : body && JSON.parse(body);
    if (method !== "GET") db.writes.push(method);
    const out = route(method, url.replace("https://discord.com/api/v10", ""), json);
    return out === null ? new Response(null, { status: 204 }) : Response.json(out);
  };
  return { db, run: (opts = {}) => install({ api: client("x", fetchImpl), guildId: G, log: () => {}, ...opts }) };
}

test("builds everything, survives a rate limit, and a re-run creates nothing new", async () => {
  const { db, run } = fakeDiscord({ rateLimitOnce: true });
  const result = await run();
  assert.deepEqual(result, { warnings: [], leftovers: ["general-0"] });
  assert.equal(db.channels.length, 1 + bp.categories.length + channels.length);
  assert.ok(!JSON.stringify(db.messages).includes("{#") && !JSON.stringify(db).includes("undefined"));

  const everyone = db.guild.id;
  const VIEW = 1n << 10n;
  for (const name of ["🚪・room-404", "🗄️・back-office", "📹・security-desk"]) {
    const o = db.channels.find((c) => c.name === name).permission_overwrites.find((x) => x.id === everyone);
    assert.ok(BigInt(o.deny) & VIEW, `${name} must be private`);
  }
  assert.equal(BigInt(db.roles[0].permissions) & (1n << 17n), 0n);

  const count = () => ["roles", "channels", "messages", "emojis", "rules", "events"].map((k) => db[k].length);
  const before = count();
  db.writes.length = 0;
  await run();
  assert.deepEqual(count(), before);
  assert.ok(!db.writes.includes("POST") && !db.writes.includes("DELETE"));
});

test("refuses without admin, or on an established server, before changing anything", async () => {
  const noAdmin = fakeDiscord({ admin: false });
  await assert.rejects(noAdmin.run(), /Administrator/);
  const busy = fakeDiscord({ extraChannels: 20 });
  await assert.rejects(busy.run(), /fresh server/);
  assert.deepEqual([...noAdmin.db.writes, ...busy.db.writes], []);
  await busy.run({ force: true });
});
