const { Client, GatewayIntentBits } = require("discord.js");

const token = process.env.DISCORD_TOKEN;

if (!token) {
  console.error("ERRO: configure a variável DISCORD_TOKEN no painel da hospedagem.");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

client.once("ready", () => {
  console.log(`Berlin FM Bot conectado como ${client.user.tag}`);
  console.log("Bot iniciado e aguardando configuração da rádio.");
});

client.login(token).catch((error) => {
  console.error("Não foi possível conectar o bot ao Discord:", error.message);
  process.exit(1);
});
