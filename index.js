const { Client, GatewayIntentBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const cooldown = new Map();
const progress = new Map();

const TASK_CHANNEL_ID = '1495489406331785410'; // 🗒️zadania
const MOD_CHANNEL_ID = '1494424076016554077';  // 🔧moderacja

// ✅ BOT GOTOWY
client.on('ready', () => {
  console.log(`Zalogowano jako ${client.user.tag}`);
});

// 💬 WIADOMOŚCI
client.on('messageCreate', async message => {
  if (message.author.bot) return;

  if (message.channel.id !== TASK_CHANNEL_ID) return;

  const userId = message.author.id;

  // cooldown 1 minuta
  if (cooldown.has(userId)) {
    const timeLeft = cooldown.get(userId) - Date.now();
    if (timeLeft > 0) {
      await message.delete().catch(() => {});
      return;
    }
  }

  await message.delete().catch(() => {});

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('btn1')
      .setLabel('1️⃣')
      .setStyle(ButtonStyle.Primary),

    new ButtonBuilder()
      .setCustomId('btn2')
      .setLabel('2️⃣')
      .setStyle(ButtonStyle.Success)
  );

  await message.channel.send({
    content: `${message.author}, kliknij 1️⃣ i 2️⃣ aby wykonać zadanie`,
    components: [row]
  });

  progress.set(userId, []);
});

// 🔘 PRZYCISKI
client.on('interactionCreate', async interaction => {
  if (!interaction.isButton()) return;

  const userId = interaction.user.id;

  if (!progress.has(userId)) return;

  let userProgress = progress.get(userId);

  if (!userProgress.includes(interaction.customId)) {
    userProgress.push(interaction.customId);
  }

  await interaction.reply({ content: 'Kliknięto!', ephemeral: true });

  if (userProgress.includes('btn1') && userProgress.includes('btn2')) {

    progress.delete(userId);
    cooldown.set(userId, Date.now() + 60000);

    const modChannel = interaction.guild.channels.cache.get(MOD_CHANNEL_ID);

    if (modChannel) {
      modChannel.send(
        `📌 ${interaction.user} wykonał zadanie!\nNadaj nagrodę: +10 💰 +50 XP`
      );
    }

    await interaction.followUp({
      content: `✅ Zadanie wykonane! Administracja została powiadomiona.`,
      ephemeral: true
    });
  }
});

// 🔐 TOKEN
client.login(process.env.TOKEN);