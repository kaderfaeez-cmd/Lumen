# Hotel Afterglow

A complete Discord server as code: floors, roles, onboarding, AutoMod, weekly events,
artwork and a room that isn't on the floor plan. It uses only Discord's built-in
features, so nothing has to stay running once it's built.

## Build it

You need Node 20+ and a **new, empty** Discord server that you own.

1. In Discord: **+ > Create My Own**. Bots can't create servers, so this part is by hand.
2. At <https://discord.com/developers/applications>: **New Application**, then **Bot > Reset Token** and copy the token. Treat it like a password.
3. Invite the bot, replacing `APP_ID` with the Application ID:
   `https://discord.com/oauth2/authorize?client_id=APP_ID&scope=bot&permissions=8`
4. Get the server ID: **User Settings > Advanced > Developer Mode**, then right-click the server > **Copy Server ID**.
5. Set `DISCORD_BOT_TOKEN` and `DISCORD_GUILD_ID` in your shell, then:

```bash
node discord/install.mjs --apply
```

Without `--apply` it only prints the plan. **When it's done, kick the bot**: it has
Administrator and is no longer needed.

## Change it

Everything lives in `blueprint.mjs`. Edit and re-run: items are matched by name and
updated, and nothing is ever deleted. Renaming something therefore creates a new one.
Events are created once and then left alone; their times are in UTC.

Run the tests with `node --test discord/install.test.mjs`.
