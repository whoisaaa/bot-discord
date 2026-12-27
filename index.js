require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client, GatewayIntentBits } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
});

// Membuat wadah daftar perintah menggunakan Map bawaan JavaScript
client.commands = new Map();

// Membaca semua file berakhiran .js di dalam folder 'commands'
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);
  const command = require(filePath);
  client.commands.set(command.name, command);
}

client.once('clientReady', () => {
  console.log(`Bot siap! Login sebagai ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  const args = message.content.trim().split(/ +/);
  const command = args[0].toLowerCase();

  if (client.commands.has(command)) {
    try {
      const cmd = client.commands.get(command);
      await cmd.execute(message, args);
    } catch (error) {
      console.error(error);
      message.reply('Terjadi kesalahan saat menjalankan perintah ini!');
    }
    return;
  }
});

const interactionHandler = require('./events/interactionCreate');

client.on('interactionCreate', async (interaction) => {
  await interactionHandler.execute(interaction);
});

client.login(process.env.DISCORD_TOKEN);
