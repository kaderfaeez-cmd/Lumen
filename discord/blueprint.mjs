// The whole server, as data. Edit this file and re-run the installer to change it.
// Channels and roles are cross-referenced by `key`, never by Discord ID.

export const TEXT = 0, VOICE = 2, NEWS = 5, STAGE = 13, FORUM = 15, MEDIA = 16;

export const server = {
  name: "Hotel Afterglow",
  description: "A hotel that only exists at night. Check in, take a key, stay as long as you like.",
  icon: "icon.png",
  rulesChannel: "rules",
  staffUpdatesChannel: "office",
  systemChannel: "lobby",
  afkChannel: "asleep",
};

// Highest first. `perms` are names from PERMS in install.mjs.
export const roles = [
  { key: "manager", name: "Night Manager", color: 0xffb454, hoist: true, perms: ["KICK_MEMBERS", "BAN_MEMBERS", "MANAGE_CHANNELS", "MANAGE_MESSAGES", "MANAGE_THREADS", "MANAGE_EVENTS", "MODERATE_MEMBERS", "MUTE_MEMBERS", "MOVE_MEMBERS", "VIEW_AUDIT_LOG", "MENTION_EVERYONE"] },
  { key: "concierge", name: "Concierge", color: 0xff7a59, hoist: true, perms: ["KICK_MEMBERS", "MANAGE_MESSAGES", "MANAGE_THREADS", "MODERATE_MEMBERS", "MUTE_MEMBERS", "MOVE_MEMBERS"] },
  { key: "resident", name: "Permanent Resident", color: 0xf4e3c1, hoist: true },
  { key: "pink", name: "Neon Pink", color: 0xff4fa3 },
  { key: "cyan", name: "Pool Light", color: 0x3fd8e8 },
  { key: "violet", name: "Last Hour", color: 0xa07bff },
  { key: "green", name: "Exit Sign", color: 0x4be08a },
  { key: "red", name: "Vacancy Red", color: 0xff5252 },
  { key: "arcade", name: "Arcade Key" },
  { key: "studio", name: "Studio Key" },
  { key: "cinema", name: "Cinema Key" },
  { key: "library", name: "Library Key" },
  { key: "r404", name: "Room 404" },
  { key: "events", name: "Wake-Up Call: Events", mentionable: true },
  { key: "games", name: "Wake-Up Call: Games", mentionable: true },
];

const tags = (...pairs) => pairs.map(([emoji_name, name]) => ({ name, emoji_name }));

// access: "readonly" = everyone reads, staff post. "staff" / a role key = private to them.
export const categories = [
  {
    key: "ground", name: "━━ GROUND FLOOR ━━",
    channels: [
      { key: "desk", type: TEXT, name: "🛎️・front-desk", access: "readonly", topic: "Start here. Your key, a floor plan, and where the good chairs are." },
      { key: "rules", type: TEXT, name: "📜・house-rules", access: "readonly", topic: "Short, and we mean them." },
      { key: "news", type: NEWS, name: "📣・intercom", access: "readonly", topic: "Announcements only. Follow this channel to hear it from your own server." },
      { key: "lobby", type: TEXT, name: "🌙・lobby", topic: "The main room. Someone is usually awake." },
      { key: "checkin", type: TEXT, name: "🖋️・guest-book", slow: 60, topic: "Sign in: what to call you, what you're into, and the last thing that kept you up past 3am." },
      { key: "postcards", type: TEXT, name: "📮・postcards", topic: "Photos from wherever you are tonight. Pets are always on topic." },
      { key: "wrong", type: TEXT, name: "🎭・wrong-answers-only", slow: 5, topic: "Ask a real question. Receive terrible advice. Correct answers will be escorted out." },
      { key: "help", type: TEXT, name: "🔔・ring-the-bell", topic: "Lost, stuck, or need staff? Ring here." },
    ],
  },
  {
    key: "arcadeFloor", name: "━━ 2F · THE ARCADE ━━",
    channels: [
      { key: "lfg", type: FORUM, name: "🕹️・player-two-wanted", reaction: "✋", topic: "Need people? Post the game, when, your region and how sweaty it gets. React ✋ to join.", tags: tags(["🌙", "Tonight"], ["📅", "Planned"], ["🛋️", "Chill"], ["🔥", "Ranked"], ["🆕", "Beginners welcome"], ["✅", "Full"]) },
      { key: "gamechat", type: TEXT, name: "👾・arcade-floor", topic: "Everything you're playing, about to play, or pretending to have finished." },
      { key: "clips", type: MEDIA, name: "🎬・instant-replay", reaction: "🔥", topic: "Clips and screenshots. Spectacular failures preferred.", tags: tags(["🏆", "Clutch"], ["💀", "Fail"], ["🖼️", "Screenshot"]) },
      { key: "cab1", type: VOICE, name: "🕹️ Cabinet One" },
      { key: "cab2", type: VOICE, name: "🕹️ Cabinet Two" },
      { key: "duo", type: VOICE, name: "🎯 Duo Booth", limit: 2 },
    ],
  },
  {
    key: "studioFloor", name: "━━ 3F · THE STUDIO ━━",
    channels: [
      { key: "wip", type: FORUM, name: "🛠️・workbench", reaction: "💡", topic: "One thread per project, updated as you go. Say what kind of feedback you want: cheerleading, gentle or brutal.", tags: tags(["💻", "Code"], ["🎨", "Art & design"], ["🎵", "Music"], ["✍️", "Writing"], ["📷", "Photo & video"], ["🙏", "Feedback wanted"], ["🚢", "Shipped"]) },
      { key: "gallery", type: MEDIA, name: "🖼️・gallery", reaction: "💛", topic: "Finished work, hung on the wall. Your own only, and credit collaborators.", tags: tags(["🎨", "Art"], ["💻", "Build"], ["🎵", "Sound"], ["📷", "Photo"]) },
      { key: "shop", type: TEXT, name: "🧰・shop-talk", topic: "Tools, techniques and strong opinions about fonts." },
      { key: "dnd", type: VOICE, name: "🔕 Do Not Disturb (cowork)" },
    ],
  },
  {
    key: "cinemaFloor", name: "━━ 4F · THE CINEMA ━━",
    channels: [
      { key: "showing", type: TEXT, name: "🍿・now-showing", topic: "Films and shows. Spoilers go behind ||bars|| for two weeks." },
      { key: "aux", type: TEXT, name: "🎧・aux-cord", topic: "One song at a time, with a reason to listen." },
      { key: "ballot", type: TEXT, name: "🗳️・whats-next", topic: "Pitch and poll the next screening." },
      { key: "screen", type: VOICE, name: "🎞️ Screening Room" },
      { key: "ballroom", type: STAGE, name: "🎤 The Ballroom", topic: "Open mics, talks and listening parties" },
    ],
  },
  {
    key: "libraryFloor", name: "━━ 5F · THE LIBRARY ━━",
    channels: [
      { key: "rabbit", type: FORUM, name: "🕳️・rabbit-holes", reaction: "🧠", topic: "Bring back something fascinating. Link your source and say why it got you.", tags: tags(["🔬", "Science"], ["🏛️", "History"], ["👁️", "Mystery"], ["🤖", "Tech"], ["💭", "Philosophy"], ["🌀", "Just weird"]) },
      { key: "books", type: TEXT, name: "📚・nightstand", topic: "What's on yours?" },
      { key: "threeam", type: TEXT, name: "🕒・3am-thoughts", topic: "Too strange for the lobby, too good to lose." },
    ],
  },
  {
    key: "roof", name: "━━ ROOFTOP ━━",
    channels: [
      { key: "bar", type: VOICE, name: "🍸 Rooftop Bar" },
      { key: "pool", type: VOICE, name: "🌊 Poolside" },
      { key: "elevator", type: VOICE, name: "🛗 Stuck in the Elevator", limit: 4 },
      { key: "asleep", type: VOICE, name: "💤 Asleep in the Lobby" },
    ],
  },
  {
    key: "hidden", name: "━━ ▓▓▓▓▓ ━━", access: "r404",
    channels: [
      { key: "room404", type: TEXT, name: "🚪・room-404", access: "r404", topic: "This room is not on the floor plan. Don't mention it downstairs." },
      { key: "static", type: VOICE, name: "📺 static", access: "r404" },
    ],
  },
  {
    key: "backstage", name: "━━ STAFF ONLY ━━", access: "staff",
    channels: [
      { key: "office", type: TEXT, name: "🗄️・back-office", access: "staff", topic: "Staff talk, plus notices from Discord." },
      { key: "security", type: TEXT, name: "📹・security-desk", access: "staff", topic: "AutoMod alerts land here." },
    ],
  },
];

// Messages may use {#channelKey} for a channel link. `title` identifies a message on re-runs.
export const messages = [
  {
    channel: "desk", image: "banner.png", title: "Good evening. We've been expecting you.", color: 0xffb454,
    body: `The hotel appears around dusk, wherever you happen to be. Checkout is whenever you like.

**Three things to do first**
1. Skim the {#rules}. It takes thirty seconds.
2. Sign the {#checkin}.
3. Say hello in the {#lobby}.

**Floor plan**
**Rooftop** · voice lounges, no agenda
**5F Library** · {#rabbit} {#books} {#threeam}
**4F Cinema** · {#showing} {#aux} {#ballot}
**3F Studio** · {#wip} {#gallery} {#shop}
**2F Arcade** · {#lfg} {#gamechat} {#clips}

Missing a floor? Open **Channels & Roles** at the top of the channel list to change your keys, name colour and wake-up calls.

*There are 403 rooms. Please disregard any other number.*`,
  },
  {
    channel: "rules", title: "House rules", color: 0xff7a59,
    body: `**1. Be good company.** No harassment, hate or slurs. "Joking" isn't a pass.
**2. Mind the walls.** No sharing anyone's private details, DMs or photos without a yes.
**3. Keep it lobby-safe.** No sexual content, gore or anything illegal, on any floor.
**4. No soliciting.** No spam, scams or unasked-for DMs. Your own projects belong in {#wip}.
**5. Right floor, please.** Roughly on topic is fine.
**6. Staff have the last word.** Disagree? Ring {#help} and we'll talk it through.

Usually it goes warning, timeout, then checkout. Serious things skip straight to checkout. [Discord's Community Guidelines](https://discord.com/guidelines) apply too.`,
  },
  {
    channel: "room404", title: "You took the key.", color: 0x4be08a,
    body: `So you're the type who does.

There is one tradition here. Leave **one true, harmless secret** and read the one above yours.

What's said in 404 stays in 404. The house rules still apply; the walls just listen better.`,
  },
];

export const onboarding = {
  defaults: ["desk", "rules", "news", "lobby", "checkin", "postcards", "wrong", "help", "bar", "pool", "elevator"],
  prompts: [
    {
      title: "Which keys would you like?", single: false, required: true,
      options: [
        { title: "The Arcade", emoji: "🕹️", description: "Games, clips and finding a player two", roles: ["arcade"], channels: ["lfg", "gamechat", "clips", "cab1", "cab2", "duo"] },
        { title: "The Studio", emoji: "🎨", description: "Making things, and company while you do", roles: ["studio"], channels: ["wip", "gallery", "shop", "dnd"] },
        { title: "The Cinema", emoji: "🍿", description: "Film nights, music and the Ballroom", roles: ["cinema"], channels: ["showing", "aux", "ballot", "screen", "ballroom"] },
        { title: "The Library", emoji: "📚", description: "Rabbit holes, books and 3am thoughts", roles: ["library"], channels: ["rabbit", "books", "threeam"] },
      ],
    },
    {
      title: "Pick your neon", single: true, required: false,
      options: [
        { title: "Neon Pink", emoji: "🌸", description: "The sign out front", roles: ["pink"] },
        { title: "Pool Light", emoji: "🌊", description: "Cyan, rippling", roles: ["cyan"] },
        { title: "Last Hour", emoji: "🔮", description: "The violet just before dawn", roles: ["violet"] },
        { title: "Exit Sign", emoji: "🟢", description: "Green, always on", roles: ["green"] },
        { title: "Vacancy Red", emoji: "🔴", description: "Humming faintly", roles: ["red"] },
      ],
    },
    {
      title: "Any wake-up calls?", single: false, required: false,
      options: [
        { title: "Events", emoji: "🎟️", description: "Ping me for screenings and open mics", roles: ["events"] },
        { title: "Games", emoji: "🎮", description: "Ping me when people need players", roles: ["games"] },
      ],
    },
    {
      title: "There's an unnumbered key on the desk. The clerk looks away.", single: true, required: false,
      options: [
        { title: "Take it", emoji: "🗝️", description: "The clerk says nothing.", roles: ["r404"] },
        { title: "Leave it", emoji: "🛎️", description: "Probably wise.", channels: ["lobby"] },
      ],
    },
  ],
};

export const automod = [
  { name: "House: slurs & explicit words", trigger_type: 4, trigger_metadata: { presets: [2, 3] }, block: "That language isn't welcome here." },
  { name: "House: spam", trigger_type: 3, block: "That looked like spam. Ring the bell if we got it wrong." },
  { name: "House: mass mentions", trigger_type: 5, trigger_metadata: { mention_total_limit: 6, mention_raid_protection_enabled: true }, block: "Too many mentions at once.", timeout: 600 },
  { name: "House: scam links", trigger_type: 1, trigger_metadata: { keyword_filter: ["*free nitro*", "*nitro for free*", "*steam gift 50*", "*claim your nitro*"] }, block: "That matches a common scam.", timeout: 600 },
];

// Weekly, in UTC. weekday: 0 = Monday … 6 = Sunday.
export const events = [
  { name: "Late Screening", channel: "screen", weekday: 4, hour: 20, description: "Friday film night. Vote on the film in #whats-next, bring your own popcorn." },
  { name: "Open Mic at the Ballroom", channel: "ballroom", weekday: 6, hour: 19, description: "Songs, stories, five-minute talks on something you love. Listening counts as taking part." },
];

export const emojis = ["ag_key", "ag_moon", "ag_bell", "ag_martini", "ag_404", "ag_dnd"];
