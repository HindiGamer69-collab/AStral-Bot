import "dotenv/config";
import { REST, Routes } from "discord.js";
import { commands } from "./commands.js";

const { DISCORD_BOT_TOKEN, DISCORD_APPLICATION_ID, DISCORD_GUILD_ID } = process.env;

if (!DISCORD_BOT_TOKEN || !DISCORD_APPLICATION_ID) {
  console.error("Missing DISCORD_BOT_TOKEN or DISCORD_APPLICATION_ID in env.");
  process.exit(1);
}

const rest = new REST({ version: "10" }).setToken(DISCORD_BOT_TOKEN);

try {
  if (DISCORD_GUILD_ID) {
    console.log(`Registering ${commands.length} guild command(s) to ${DISCORD_GUILD_ID}...`);
    await rest.put(
      Routes.applicationGuildCommands(DISCORD_APPLICATION_ID, DISCORD_GUILD_ID),
      { body: commands },
    );
  } else {
    console.log(`Registering ${commands.length} global command(s) (may take up to 1 hour to propagate)...`);
    await rest.put(Routes.applicationCommands(DISCORD_APPLICATION_ID), { body: commands });
  }
  console.log("✅ Commands registered.");
} catch (err) {
  console.error("Failed to register commands:", err);
  process.exit(1);
}
