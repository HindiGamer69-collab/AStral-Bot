import "dotenv/config";
import { Client, GatewayIntentBits, EmbedBuilder, AttachmentBuilder } from "discord.js";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { TIER_POINTS } from "./commands.js";
import { addResult, getResults } from "./storage.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(__dirname, "assets");

const GAMEMODE_ICONS = {
  "Midfight": "midfight.png",
  "Build UHC": "builduhc.png",
  "Boxing": "boxing.png",
  "Bridge": "bridge.webp",
  "Fireball Fight": "fireballfight.webp",
  "Bedfight": "bedfight.webp",
  "Skywars": "skywars.webp",
};

function gamemodeAttachment(gamemode) {
  const file = GAMEMODE_ICONS[gamemode];
  if (!file) return null;
  const attachment = new AttachmentBuilder(path.join(ASSETS, file), { name: file });
  return { attachment, url: `attachment://${file}` };
}

const { DISCORD_BOT_TOKEN } = process.env;
if (!DISCORD_BOT_TOKEN) {
  console.error("Missing DISCORD_BOT_TOKEN in env.");
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once("ready", (c) => {
  console.log(`✅ Logged in as ${c.user.tag}`);
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  try {
    if (interaction.commandName === "result") {
      await handleResult(interaction);
    } else if (interaction.commandName === "leaderboard") {
      await handleLeaderboard(interaction);
    } else if (interaction.commandName === "profile") {
      await handleProfile(interaction);
    } else if (interaction.commandName === "livelb") {
      await handleLiveLeaderboard(interaction);
    }
  } catch (err) {
    console.error(err);
    const msg = { content: "Something went wrong.", ephemeral: true };
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(msg);
    } else {
      await interaction.reply(msg);
    }
  }
});

const RESULT_ROLE_ID = "1456894990897647648";

async function handleResult(interaction) {
  const memberRoles = interaction.member?.roles;
  const hasRole = typeof memberRoles?.cache?.has === "function"
    ? memberRoles.cache.has(RESULT_ROLE_ID)
    : Array.isArray(memberRoles)
      ? memberRoles.includes(RESULT_ROLE_ID)
      : false;
  if (!hasRole) {
    await interaction.reply({
      content: "You don't have permission to use this command.",
      ephemeral: true,
    });
    return;
  }

  const member = interaction.options.getUser("member", true);
  const tester = interaction.options.getUser("tester", true);
  const gamemode = interaction.options.getString("gamemode", true);
  const tierBefore = interaction.options.getString("tier_before", true);
  const tierAfter = interaction.options.getString("tier_after", true);
  const winsPlayer = interaction.options.getInteger("wins_player", true);
  const winsTester = interaction.options.getInteger("wins_tester", true);

  await addResult({
    memberId: member.id,
    memberTag: member.tag,
    testerId: tester.id,
    testerTag: tester.tag,
    gamemode,
    tierBefore,
    tierAfter,
    winsPlayer,
    winsTester,
  });

  const icon = gamemodeAttachment(gamemode);
  const embed = new EmbedBuilder()
    .setTitle(`${gamemode} — Tier Result`)
    .setColor(0x2b2d31)
    .setDescription(`<@${member.id}> has been placed at **${tierAfter}** in ${gamemode}`)
    .addFields(
      { name: "Tier Before", value: tierBefore, inline: true },
      { name: "Tier After", value: tierAfter, inline: true },
      { name: "Tester", value: tester.username, inline: true },
      {
        name: "Fight 1",
        value: `**${member.username}** ${winsPlayer} – ${winsTester} **${tester.username}**`,
        inline: false,
      },
    )
    .setTimestamp();
  if (icon) embed.setThumbnail(icon.url);

  await interaction.reply({ embeds: [embed], files: icon ? [icon.attachment] : [] });
}

const LIVE_LB_ROLE_ID = "1456901724479557829";
const LIVE_LB_INTERVAL_MS = 60_000;
const liveLeaderboards = new Map(); // messageId -> { channelId, messageId, gamemode }

async function buildLeaderboardPayload(gamemode, { live = false } = {}) {
  const rows = await getResults({ gamemode: gamemode ?? undefined });

  const icon = gamemode ? gamemodeAttachment(gamemode) : null;
  const title = gamemode ? `Leaderboard — ${gamemode}` : "Overall Leaderboard";

  if (rows.length === 0) {
    const embed = new EmbedBuilder()
      .setTitle(title)
      .setColor(0xfee75c)
      .setDescription(gamemode ? `No results yet for **${gamemode}**.` : "No results recorded yet.")
      .setFooter({ text: live ? "Live · updates every minute" : " " })
      .setTimestamp();
    if (icon) embed.setThumbnail(icon.url);
    return { embeds: [embed], files: icon ? [icon.attachment] : [] };
  }

  const byMember = new Map();
  for (const r of rows) {
    const key = r.memberId;
    if (!byMember.has(key)) {
      byMember.set(key, { memberId: r.memberId, memberTag: r.memberTag, wins: 0, bestByMode: new Map() });
    }
    const agg = byMember.get(key);
    agg.wins += r.winsPlayer || 0;
    const pts = TIER_POINTS[r.tierAfter] ?? 0;
    const prev = agg.bestByMode.get(r.gamemode) ?? 0;
    if (pts > prev) agg.bestByMode.set(r.gamemode, pts);
  }

  const ranked = [...byMember.values()]
    .map((m) => ({ ...m, score: [...m.bestByMode.values()].reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.score - a.score || b.wins - a.wins)
    .slice(0, 10);

  const medal = (i) => (i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `**#${i + 1}**`);
  const lines = ranked.map((m, i) => `${medal(i)} <@${m.memberId}> — ${m.score} pts · ${m.wins} wins`);

  const embed = new EmbedBuilder()
    .setTitle(title)
    .setColor(0xfee75c)
    .setDescription(lines.join("\n"))
    .setFooter({
      text: live
        ? `Live · updates every minute · Top ${ranked.length} of ${byMember.size}`
        : `Top ${ranked.length} of ${byMember.size} player(s)`,
    })
    .setTimestamp();
  if (icon) embed.setThumbnail(icon.url);

  return { embeds: [embed], files: icon ? [icon.attachment] : [] };
}

async function handleLeaderboard(interaction) {
  const gamemode = interaction.options.getString("gamemode");
  const payload = await buildLeaderboardPayload(gamemode);
  await interaction.reply(payload);
}

async function handleLiveLeaderboard(interaction) {
  const memberRoles = interaction.member?.roles;
  const hasRole = typeof memberRoles?.cache?.has === "function"
    ? memberRoles.cache.has(LIVE_LB_ROLE_ID)
    : Array.isArray(memberRoles)
      ? memberRoles.includes(LIVE_LB_ROLE_ID)
      : false;
  if (!hasRole) {
    await interaction.reply({ content: "You don't have permission to use this command.", ephemeral: true });
    return;
  }

  const gamemode = interaction.options.getString("gamemode");
  const payload = await buildLeaderboardPayload(gamemode, { live: true });
  await interaction.reply(payload);
  const sent = await interaction.fetchReply();
  liveLeaderboards.set(sent.id, { channelId: sent.channelId, messageId: sent.id, gamemode });
}

setInterval(async () => {
  for (const [id, info] of liveLeaderboards) {
    try {
      const channel = await client.channels.fetch(info.channelId);
      if (!channel?.isTextBased()) continue;
      const message = await channel.messages.fetch(info.messageId);
      const payload = await buildLeaderboardPayload(info.gamemode, { live: true });
      await message.edit(payload);
    } catch (err) {
      console.error("Live leaderboard update failed", id, err?.message);
      if (err?.code === 10008 || err?.code === 10003) liveLeaderboards.delete(id);
    }
  }
}, LIVE_LB_INTERVAL_MS);

async function handleProfile(interaction) {
  const target = interaction.options.getUser("member") ?? interaction.user;
  const all = await getResults();

  const asMember = all.filter((r) => r.memberId === target.id);
  const asTester = all.filter((r) => r.testerId === target.id);

  if (asMember.length === 0 && asTester.length === 0) {
    await interaction.reply({
      content: `No data found for ${target.tag}.`,
      ephemeral: true,
    });
    return;
  }

  // Sort member results chronologically
  const memberSorted = [...asMember].sort(
    (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
  );

  // Current tier = most recent tierAfter overall (with gamemode label)
  const latest = memberSorted[memberSorted.length - 1];
  const currentTier = latest ? `${latest.tierAfter} (${latest.gamemode})` : "—";

  // Totals
  const totalWins = asMember.reduce((s, r) => s + (r.winsPlayer || 0), 0);
  const totalLosses = asMember.reduce((s, r) => s + (r.winsTester || 0), 0);
  const totalTests = asMember.length;
  const winRate =
    totalWins + totalLosses > 0
      ? `${((totalWins / (totalWins + totalLosses)) * 100).toFixed(1)}%`
      : "—";

  // Best gamemode = highest tier points achieved
  let bestGamemode = "—";
  let bestPts = -1;
  const bestByMode = new Map();
  for (const r of asMember) {
    const pts = TIER_POINTS[r.tierAfter] ?? 0;
    if (pts > (bestByMode.get(r.gamemode) ?? -1)) bestByMode.set(r.gamemode, pts);
  }
  for (const [mode, pts] of bestByMode) {
    if (pts > bestPts) {
      bestPts = pts;
      bestGamemode = mode;
    }
  }

  // Tester stats
  const testsGiven = asTester.length;
  const testerWins = asTester.reduce((s, r) => s + (r.winsTester || 0), 0);
  const testerLosses = asTester.reduce((s, r) => s + (r.winsPlayer || 0), 0);
  const testerWinRate =
    testerWins + testerLosses > 0
      ? `${((testerWins / (testerWins + testerLosses)) * 100).toFixed(1)}%`
      : "—";
  const testerStats =
    testsGiven > 0
      ? `${testsGiven} tests · ${testerWins}W / ${testerLosses}L · ${testerWinRate}`
      : "Not a tester";

  // Recent tier changes (last 5)
  const recent = memberSorted.slice(-5).reverse();
  const recentLines = recent.length
    ? recent
        .map(
          (r) =>
            `• **${r.gamemode}**: ${r.tierBefore} → **${r.tierAfter}**`,
        )
        .join("\n")
    : "No recent changes";

  const icon = bestGamemode !== "—" ? gamemodeAttachment(bestGamemode) : null;
  const embed = new EmbedBuilder()
    .setTitle(`Profile — ${target.username}`)
    .setColor(0x57f287)
    .setThumbnail(target.displayAvatarURL())
    .addFields(
      { name: "Username", value: `<@${target.id}>`, inline: true },
      { name: "Current Tier", value: currentTier, inline: true },
      { name: "Best Gamemode", value: bestGamemode, inline: true },
      { name: "Total Wins", value: String(totalWins), inline: true },
      { name: "Total Losses", value: String(totalLosses), inline: true },
      { name: "Total Tests", value: String(totalTests), inline: true },
      { name: "Win Rate", value: winRate, inline: true },
      { name: "Tester Stats", value: testerStats, inline: false },
      { name: "Recent Tier Changes", value: recentLines, inline: false },
    )
    .setTimestamp();
  if (icon) embed.setImage(icon.url);

  await interaction.reply({ embeds: [embed], files: icon ? [icon.attachment] : [] });
}

client.login(DISCORD_BOT_TOKEN);
