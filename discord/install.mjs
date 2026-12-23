#!/usr/bin/env node
// Builds the server in blueprint.mjs on an existing Discord server.
//   node discord/install.mjs           print the plan, no network
//   node discord/install.mjs --apply   build it (safe to re-run; never deletes anything)
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import * as bp from "./blueprint.mjs";

const API = "https://discord.com/api/v10";
const PERMS = {
  KICK_MEMBERS: 1n << 1n, BAN_MEMBERS: 1n << 2n, MANAGE_CHANNELS: 1n << 4n, VIEW_AUDIT_LOG: 1n << 7n,
  VIEW_CHANNEL: 1n << 10n, SEND_MESSAGES: 1n << 11n, MANAGE_MESSAGES: 1n << 13n, MENTION_EVERYONE: 1n << 17n,
  CONNECT: 1n << 20n, MUTE_MEMBERS: 1n << 22n, MOVE_MEMBERS: 1n << 24n, MANAGE_EVENTS: 1n << 33n,
  MANAGE_THREADS: 1n << 34n, CREATE_PUBLIC_THREADS: 1n << 35n, CREATE_PRIVATE_THREADS: 1n << 36n,
  SEND_MESSAGES_IN_THREADS: 1n << 38n, MODERATE_MEMBERS: 1n << 40n, PIN_MESSAGES: 1n << 51n,
};
const ADMINISTRATOR = 1n << 3n;
const bits = (...names) => names.reduce((sum, n) => sum | PERMS[n], 0n).toString();
const asset = (name) => readFile(new URL(`./assets/${name}`, import.meta.url));
const dataUri = async (name) => `data:image/png;base64,${(await asset(name)).toString("base64")}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function client(token, fetchImpl = fetch) {
  return async function api(method, path, body, file) {
    for (let attempt = 1; ; attempt++) {
      const headers = {
        Authorization: `Bot ${token}`,
        "User-Agent": "DiscordBot (https://discord.com, 1.0)",
        "X-Audit-Log-Reason": "Server blueprint",
      };
      let payload;
      if (file) {
        payload = new FormData();
        payload.set("payload_json", JSON.stringify(body));
        payload.set("files[0]", new Blob([file.data], { type: "image/png" }), file.name);
      } else if (body !== undefined) {
        headers["Content-Type"] = "application/json";
        payload = JSON.stringify(body);
      }
      const res = await fetchImpl(API + path, { method, headers, body: payload });
      const text = await res.text();
      if (res.ok) return text ? JSON.parse(text) : null;
      if (res.status === 429 && attempt <= 8) {
        let wait = Number(res.headers.get("retry-after")) || 1;
        try { wait = JSON.parse(text).retry_after ?? wait; } catch {}
        if (wait <= 120) { await sleep(wait * 1000 + 100); continue; }
      }
      const error = new Error(`${method} ${path} → ${res.status} ${text.slice(0, 600)}`);
      error.status = res.status;
      throw error;
    }
  };
}

function overwrites(access, roleId, guildId) {
  if (!access) return [];
  const staff = [roleId.manager, roleId.concierge];
  if (access === "readonly") {
    const post = bits("SEND_MESSAGES", "CREATE_PUBLIC_THREADS", "CREATE_PRIVATE_THREADS", "SEND_MESSAGES_IN_THREADS");
    return [
      { id: guildId, type: 0, allow: "0", deny: post },
      { id: roleId.manager, type: 0, allow: post, deny: "0" },
    ];
  }
  const see = bits("VIEW_CHANNEL", "CONNECT");
  const allowed = access === "staff" ? staff : [roleId[access], ...staff];
  return [
    { id: guildId, type: 0, allow: "0", deny: see },
    ...allowed.map((id) => ({ id, type: 0, allow: see, deny: "0" })),
  ];
}

export function nextWeekly({ weekday, hour }, now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hour));
  d.setUTCDate(d.getUTCDate() + ((weekday + 1 - d.getUTCDay() + 7) % 7));
  if (d <= now) d.setUTCDate(d.getUTCDate() + 7);
  return d.toISOString();
}

export async function install({ api, guildId, force = false, log = console.log }) {
  const warnings = [];
  const g = `/guilds/${guildId}`;
  const [me, guild, liveRoles, liveChannels] = await Promise.all([
    api("GET", "/users/@me"), api("GET", g), api("GET", `${g}/roles`), api("GET", `${g}/channels`),
  ]);

  const member = await api("GET", `${g}/members/${me.id}`);
  const mine = liveRoles.filter((r) => r.id === guildId || member.roles.includes(r.id));
  if (!mine.some((r) => BigInt(r.permissions) & ADMINISTRATOR))
    throw new Error("The bot needs the Administrator permission while it builds. Re-invite it with permissions=8.");

  const planned = new Set(bp.categories.flatMap((c) => [c.name, ...c.channels.map((ch) => ch.name)]));
  const extras = liveChannels.filter((c) => !planned.has(c.name));
  if (extras.length > 6 && !force)
    throw new Error(`"${guild.name}" already has ${extras.length} other channels. This is meant for a fresh server; add --force if you're sure.`);

  // Roles
  const roleId = {};
  for (const r of bp.roles) {
    const body = { name: r.name, color: r.color ?? 0, hoist: !!r.hoist, mentionable: !!r.mentionable, permissions: bits(...(r.perms ?? [])) };
    const live = liveRoles.find((x) => x.name === r.name && !x.managed);
    roleId[r.key] = (live ? await api("PATCH", `${g}/roles/${live.id}`, body) : await api("POST", `${g}/roles`, body)).id;
  }
  try {
    await api("PATCH", `${g}/roles`, bp.roles.map((r, i) => ({ id: roleId[r.key], position: bp.roles.length - i })));
  } catch (e) {
    if (e.status !== 403 && e.status !== 400) throw e;
    warnings.push("Couldn't sort the roles. Drag the bot's own role to the top in Server Settings > Roles, then re-run.");
  }
  const everyone = liveRoles.find((r) => r.id === guildId);
  await api("PATCH", `${g}/roles/${guildId}`, { permissions: (BigInt(everyone.permissions) & ~PERMS.MENTION_EVERYONE).toString() });
  if (!mine.some((r) => r.id === roleId.manager))
    await api("PUT", `${g}/members/${guild.owner_id}/roles/${roleId.manager}`).catch((e) => {
      if (e.status !== 403) throw e;
      warnings.push("Couldn't give you the Night Manager role; assign it yourself.");
    });
  log(`✓ ${bp.roles.length} roles`);

  // Channels
  const channelId = {};
  async function upsert(spec, type, parent_id, position) {
    const body = { name: spec.name, position, permission_overwrites: overwrites(spec.access, roleId, guildId) };
    if (parent_id) body.parent_id = parent_id;
    if (spec.topic) body.topic = spec.topic;
    if (spec.slow) body.rate_limit_per_user = spec.slow;
    if (spec.limit) body.user_limit = spec.limit;
    if (spec.reaction) body.default_reaction_emoji = { emoji_id: null, emoji_name: spec.reaction };
    const live = liveChannels.find((c) => c.name === spec.name && c.type === type);
    if (spec.tags) // keep IDs of existing tags so posts don't lose them
      body.available_tags = spec.tags.map((t) => ({ ...t, id: live?.available_tags?.find((x) => x.name === t.name)?.id }));
    const saved = live ? await api("PATCH", `/channels/${live.id}`, body) : await api("POST", `${g}/channels`, { ...body, type });
    channelId[spec.key] = saved.id;
  }
  for (const [i, c] of bp.categories.entries()) await upsert(c, 4, null, i);
  const all = bp.categories.flatMap((c) => c.channels.map((spec, i) => ({ spec, parent: c.key, i })));
  const needsCommunity = new Set([bp.NEWS, bp.STAGE, bp.FORUM, bp.MEDIA]);
  const build = async (list) => { for (const { spec, parent, i } of list) await upsert(spec, spec.type, channelId[parent], i); };

  await build(all.filter(({ spec }) => !needsCommunity.has(spec.type)));
  const s = bp.server;
  await api("PATCH", g, {
    name: s.name, description: s.description, icon: await dataUri(s.icon),
    features: [...new Set([...guild.features, "COMMUNITY"])],
    rules_channel_id: channelId[s.rulesChannel], public_updates_channel_id: channelId[s.staffUpdatesChannel],
    system_channel_id: channelId[s.systemChannel], afk_channel_id: channelId[s.afkChannel], afk_timeout: 900,
    verification_level: Math.max(2, guild.verification_level), explicit_content_filter: 2, default_message_notifications: 1,
  });
  await build(all.filter(({ spec }) => needsCommunity.has(spec.type)));
  log(`✓ ${all.length} channels on ${bp.categories.length} floors, Community enabled`);

  // Messages
  for (const m of bp.messages) {
    const id = channelId[m.channel];
    const embed = { title: m.title, color: m.color, description: m.body.replace(/\{#(\w+)\}/g, (_, k) => `<#${channelId[k]}>`) };
    const file = m.image && { name: m.image, data: await asset(m.image) };
    const body = { embeds: [embed], allowed_mentions: { parse: [] } };
    if (file) { embed.image = { url: `attachment://${m.image}` }; body.attachments = [{ id: 0, filename: m.image }]; }
    const live = (await api("GET", `/channels/${id}/messages?limit=100`)).find((x) => x.author.id === me.id && x.embeds[0]?.title === m.title);
    if (live) await api("PATCH", `/channels/${id}/messages/${live.id}`, body, file);
    else await api("POST", `/channels/${id}/messages`, body, file);
  }
  log(`✓ ${bp.messages.length} messages`);

  // Emoji
  const liveEmojis = await api("GET", `${g}/emojis`);
  for (const name of bp.emojis)
    if (!liveEmojis.some((e) => e.name === name)) await api("POST", `${g}/emojis`, { name, image: await dataUri(`${name}.png`), roles: [] });
  log(`✓ ${bp.emojis.length} emoji`);

  // AutoMod: Discord allows one spam / preset / mention rule each, so reuse any that exist.
  const liveRules = await api("GET", `${g}/auto-moderation/rules`);
  for (const { block, timeout, ...rule } of bp.automod) {
    const actions = [{ type: 1, metadata: { custom_message: block } }, { type: 2, metadata: { channel_id: channelId.security } }];
    if (timeout) actions.push({ type: 3, metadata: { duration_seconds: timeout } });
    const body = { ...rule, event_type: 1, enabled: true, actions, exempt_roles: [roleId.manager, roleId.concierge] };
    const live = liveRules.find((r) => r.name === rule.name) ?? (rule.trigger_type !== 1 && liveRules.find((r) => r.trigger_type === rule.trigger_type));
    if (live) {
      const { trigger_type, ...patch } = body;
      await api("PATCH", `${g}/auto-moderation/rules/${live.id}`, patch);
    } else await api("POST", `${g}/auto-moderation/rules`, body);
  }
  log(`✓ ${bp.automod.length} AutoMod rules`);

  // Events: created once, then yours to edit.
  const liveEvents = await api("GET", `${g}/scheduled-events`);
  for (const e of bp.events) {
    if (liveEvents.some((x) => x.name === e.name)) continue;
    const start = nextWeekly(e);
    const stage = all.find(({ spec }) => spec.key === e.channel).spec.type === bp.STAGE;
    await api("POST", `${g}/scheduled-events`, {
      name: e.name, description: e.description, channel_id: channelId[e.channel], privacy_level: 2, entity_type: stage ? 1 : 2,
      scheduled_start_time: start, recurrence_rule: { start, frequency: 2, interval: 1, by_weekday: [e.weekday] },
    });
  }
  log(`✓ ${bp.events.length} weekly events`);

  // Onboarding. New prompts and options still need an ID; Discord replaces placeholders.
  const liveOnboarding = await api("GET", `${g}/onboarding`);
  let placeholder = BigInt(Date.now() - 1420070400000) << 22n;
  const newId = () => (placeholder++).toString();
  await api("PUT", `${g}/onboarding`, {
    enabled: true, mode: 0, default_channel_ids: bp.onboarding.defaults.map((k) => channelId[k]),
    prompts: bp.onboarding.prompts.map((p) => {
      const live = liveOnboarding.prompts.find((x) => x.title === p.title);
      return {
        id: live?.id ?? newId(), type: 0, title: p.title, single_select: p.single, required: p.required, in_onboarding: true,
        options: p.options.map((o) => ({
          id: live?.options.find((x) => x.title === o.title)?.id ?? newId(),
          title: o.title, description: o.description, emoji_id: null, emoji_name: o.emoji, emoji_animated: false,
          role_ids: (o.roles ?? []).map((k) => roleId[k]), channel_ids: (o.channels ?? []).map((k) => channelId[k]),
        })),
      };
    }),
  });
  log(`✓ onboarding with ${bp.onboarding.prompts.length} questions`);

  return { warnings, leftovers: extras.map((c) => c.name) };
}

function printPlan() {
  const icon = { 0: "#", 2: "voice", 5: "news", 13: "stage", 15: "forum", 16: "media" };
  console.log(`${bp.server.name}\n${bp.server.description}\n`);
  for (const c of bp.categories) {
    console.log(c.name);
    for (const ch of c.channels) console.log(`  ${icon[ch.type].padEnd(6)}${ch.name}${ch.access ? `  [${ch.access}]` : ""}`);
  }
  console.log(`\nRoles: ${bp.roles.map((r) => r.name).join(", ")}\n\nNothing was changed. Add --apply to build it.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv.includes("--apply")) printPlan();
  else {
    const { DISCORD_BOT_TOKEN: token, DISCORD_GUILD_ID: guildId } = process.env;
    if (!token || !/^\d{17,20}$/.test(guildId ?? "")) {
      console.error("Set DISCORD_BOT_TOKEN and DISCORD_GUILD_ID first. See discord/README.md.");
      process.exit(1);
    }
    try {
      const { warnings, leftovers } = await install({ api: client(token), guildId, force: process.argv.includes("--force") });
      if (leftovers.length) console.log(`\nLeft untouched, delete if unwanted: ${leftovers.join(", ")}`);
      warnings.forEach((w) => console.log(`\n! ${w}`));
      console.log(`\nOpen: https://discord.com/channels/${guildId}`);
    } catch (e) {
      console.error(`\nStopped: ${e.message}\nFix that and re-run; it picks up where it left off.`);
      process.exit(1);
    }
  }
}
