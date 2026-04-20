const { Client, GatewayIntentBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ]
});

const cooldown = new Map();
const progress = new Map();

const TASK_CHANNEL_ID = '1495489406331785410';
const MOD_CHANNEL_ID = '1494424076016554077';
const REQUIRED_ROLE_ID = '1494385605369532547';

// ✅ READY
client.on('ready', () => {
  console.log(`Zalogowano jako ${client.user.tag}`);
});

// 💬 MESSAGE HANDLER
client.on('messageCreate', async message => {
  if (message.author.bot) return;
  if (message.channel.id !== TASK_CHANNEL_ID) return;

  const member = message.member;
  const userId = message.author.id;

  // 🔒 brak roli → usuń i stop
  if (!member.roles.cache.has(REQUIRED_ROLE_ID)) {
    await message.delete().catch(() => {});
    return;
  }

  // ⏳ cooldown check
  const now = Date.now();

  if (cooldown.has(userId)) {
    const expiration = cooldown.get(userId);

    if (now < expiration) {
      await message.delete().catch(() => {});
      return;
    } else {
      cooldown.delete(userId);
    }
  }

  await message.delete().catch(() => {});

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`btn1_${userId}`)
      .setLabel('1️⃣')
      .setStyle(ButtonStyle.Primary),

    new ButtonBuilder()
      .setCustomId(`btn2_${userId}`)
      .setLabel('2️⃣')
      .setStyle(ButtonStyle.Success)
  );

  const panel = await message.channel.send({
    content: `${message.author}, kliknij 1️⃣ i 2️⃣ aby wykonać zadanie`,
    components: [row]
  });

  progress.set(userId, {
    buttons: [],
    messageId: panel.id
  });
});

// 🔘 BUTTON HANDLER
client.on('interactionCreate', async interaction => {
  if (!interaction.isButton()) return;

  const member = interaction.member;
  const userId = interaction.user.id;

  // 🔒 brak roli
  if (!member.roles.cache.has(REQUIRED_ROLE_ID)) {
    return interaction.reply({
      content: 'Nie masz wymaganej roli.',
      ephemeral: true
    });
  }

  // 🔒 tylko autor
  if (!interaction.customId.endsWith(userId)) {
    return interaction.reply({
      content: 'To nie Twoje zadanie!',
      ephemeral: true
    });
  }

  if (!progress.has(userId)) return;

  const userData = progress.get(userId);
  const btnId = interaction.customId.split('_')[0];

  if (!userData.buttons.includes(btnId)) {
    userData.buttons.push(btnId);
  }

  await interaction.deferUpdate();

  // ✅ oba buttony kliknięte
  if (userData.buttons.includes('btn1') && userData.buttons.includes('btn2')) {

    progress.delete(userId);
    cooldown.set(userId, Date.now() + 60 * 1000); // 1 minuta

    const modChannel = interaction.guild.channels.cache.get(MOD_CHANNEL_ID);

    if (modChannel) {
      modChannel.send(
        `📌 ${interaction.user} wykonał zadanie!\nNadaj nagrodę: +10 💰 +50 XP`
      );
    }

    await interaction.message.delete().catch(() => {});
  }
});

// 🔐 LOGIN
client.login(process.env.TOKEN);