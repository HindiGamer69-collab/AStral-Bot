import { SlashCommandBuilder } from "discord.js";

export const GAMEMODES = [
  "Boxing",
  "Bedfight",
  "Bridge",
  "Build UHC",
  "Fireball Fight",
  "Midfight",
  "Skywars",
];

const TIERS_BEFORE = [
  "Unranked",
  "LT1", "LT2", "LT3", "LT4", "LT5",
  "HT1", "HT2", "HT3", "HT4", "HT5",
];

const TIERS_AFTER = [
  "LT1", "LT2", "LT3", "LT4", "LT5",
  "HT1", "HT2", "HT3", "HT4", "HT5",
];

// Points awarded per tier (used to score the leaderboard)
export const TIER_POINTS = {
  Unranked: 0,
  LT1: 1, LT2: 2, LT3: 3, LT4: 4, LT5: 5,
  HT1: 6, HT2: 7, HT3: 8, HT4: 9, HT5: 10,
};

export const resultCommand = new SlashCommandBuilder()
  .setName("result")
  .setDescription("Log a tier test result.")
  .addUserOption((o) =>
    o.setName("member").setDescription("Select the member who got tested.").setRequired(true),
  )
  .addUserOption((o) =>
    o.setName("tester").setDescription("Select the tester who tested the player.").setRequired(true),
  )
  .addStringOption((o) =>
    o.setName("gamemode")
      .setDescription("Gamemode tested.")
      .setRequired(true)
      .addChoices(...GAMEMODES.map((v) => ({ name: v, value: v }))),
  )
  .addStringOption((o) =>
    o.setName("tier_before")
      .setDescription("Tier before the test.")
      .setRequired(true)
      .addChoices(...TIERS_BEFORE.map((v) => ({ name: v, value: v }))),
  )
  .addStringOption((o) =>
    o.setName("tier_after")
      .setDescription("Tier after the test.")
      .setRequired(true)
      .addChoices(...TIERS_AFTER.map((v) => ({ name: v, value: v }))),
  )
  .addIntegerOption((o) =>
    o.setName("wins_player")
      .setDescription("Enter the number of wins by the member.")
      .setRequired(true)
      .setMinValue(0),
  )
  .addIntegerOption((o) =>
    o.setName("wins_tester")
      .setDescription("Enter the number of wins by the tester.")
      .setRequired(true)
      .setMinValue(0),
  );

export const leaderboardCommand = new SlashCommandBuilder()
  .setName("leaderboard")
  .setDescription("Show the tier leaderboard.")
  .addStringOption((o) =>
    o.setName("gamemode")
      .setDescription("Filter leaderboard by game mode (defaults to all).")
      .setRequired(false)
      .addChoices(...GAMEMODES.map((v) => ({ name: v, value: v }))),
   );

export const profileCommand = new SlashCommandBuilder()
  .setName("profile")
  .setDescription("View a player's tier profile.")
  .addUserOption((o) =>
    o.setName("member")
      .setDescription("The Discord member to look up (defaults to yourself).")
      .setRequired(false),
  );

export const liveLeaderboardCommand = new SlashCommandBuilder()
  .setName("livelb")
  .setDescription("Post a live-updating leaderboard in this channel.")
  .addStringOption((o) =>
    o.setName("gamemode")
      .setDescription("Filter leaderboard by game mode (defaults to all).")
      .setRequired(false)
      .addChoices(...GAMEMODES.map((v) => ({ name: v, value: v }))),
  );

export const commands = [
  resultCommand.toJSON(),
  leaderboardCommand.toJSON(),
  profileCommand.toJSON(),
  liveLeaderboardCommand.toJSON(),
];
