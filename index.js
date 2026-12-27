const {
  Client,
  Events,
  GatewayIntentBits,
  MessageFlags,
  SlashCommandBuilder,
} = require("discord.js");

const { DISCORD_TOKEN, BERLIN_FM_DISCORD_API_TOKEN, SITE_URL } = process.env;

for (const [nome, valor] of Object.entries({
  DISCORD_TOKEN,
  BERLIN_FM_DISCORD_API_TOKEN,
  SITE_URL,
})) {
  if (!valor) {
    console.error(`ERRO: configure a variável ${nome} no painel da hospedagem.`);
    process.exit(1);
  }
}

const api = new URL("/api/berlin-fm/discord", SITE_URL);
const comandos = [
  new SlashCommandBuilder()
    .setName("vincular")
    .setDescription("Gera um código para vincular seu Discord ao site da Berlin"),
].map((comando) => comando.toJSON());

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// Registro por servidor: o comando aparece na hora.
const registrar = (guild) =>
  guild.commands
    .set(comandos)
    .catch((erro) => console.error(`Falha ao registrar comandos em ${guild.name}:`, erro.message));

client.once(Events.ClientReady, async () => {
  console.log(`Berlin FM Bot conectado como ${client.user.tag}`);
  await Promise.all(client.guilds.cache.map(registrar));
});
client.on(Events.GuildCreate, registrar);

async function vincular(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const resposta = await fetch(api, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${BERLIN_FM_DISCORD_API_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      discord_user_id: interaction.user.id,
      discord_username: interaction.user.username,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (resposta.status === 409) {
    return interaction.editReply("Sua conta do Discord já está vinculada.");
  }
  if (!resposta.ok) throw new Error(`O site respondeu ${resposta.status}`);

  const { code } = await resposta.json();
  return interaction.editReply(
    `Seu código: **${code}**\nDigite na aba Discord do site em até 10 minutos. Não compartilhe.`,
  );
}

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== "vincular") return;
  try {
    await vincular(interaction);
  } catch (erro) {
    console.error("Falha no /vincular:", erro.message);
    await interaction
      .editReply("Não consegui gerar o código agora. Tente novamente.")
      .catch(() => {});
  }
});

client.login(DISCORD_TOKEN).catch((error) => {
  console.error("Não foi possível conectar o bot ao Discord:", error.message);
  process.exit(1);
});
