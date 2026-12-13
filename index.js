require("dotenv").config();

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  EmbedBuilder,
  GatewayIntentBits,
  PermissionFlagsBits,
  REST,
  Routes,
  SlashCommandBuilder
} = require("discord.js");

const required = ["DISCORD_TOKEN", "CLIENT_ID", "GUILD_ID"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Falta configurar ${key} no arquivo .env`);
    process.exit(1);
  }
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Verifica se o ZYRO BOT está online."),
  new SlashCommandBuilder()
    .setName("ajuda")
    .setDescription("Mostra os comandos do ZYRO BOT."),
  new SlashCommandBuilder()
    .setName("criar-canal")
    .setDescription("Cria um canal de texto ou voz.")
    .addStringOption(option =>
      option.setName("nome").setDescription("Nome do canal").setRequired(true)
    )
    .addStringOption(option =>
      option.setName("tipo")
        .setDescription("Tipo de canal")
        .setRequired(true)
        .addChoices(
          { name: "Texto", value: "texto" },
          { name: "Voz", value: "voz" }
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder()
    .setName("ticket-painel")
    .setDescription("Publica o painel para abrir tickets.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
].map(command => command.toJSON());

async function registerCommands() {
  const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
  await rest.put(
    Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
    { body: commands }
  );
  console.log("Comandos registrados no servidor.");
}

client.once("ready", () => {
  console.log(`ZYRO BOT conectado como ${client.user.tag}`);
});

client.on("interactionCreate", async interaction => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === "ping") {
        return interaction.reply({ content: "🏓 Pong! O ZYRO BOT está online.", ephemeral: true });
      }

      if (interaction.commandName === "ajuda") {
        const embed = new EmbedBuilder()
          .setColor(0x25b8c5)
          .setTitle("🤖 ZYRO BOT — Ajuda")
          .setDescription([
            "`/ping` — verifica se o bot está online.",
            "`/ajuda` — mostra esta lista.",
            "`/criar-canal` — cria canal de texto ou voz (requer Gerenciar canais).",
            "`/ticket-painel` — publica o painel de tickets (requer Gerenciar canais)."
          ].join("\n"))
          .setFooter({ text: "ZYRO BOT • Suporte do servidor" });
        return interaction.reply({ embeds: [embed], ephemeral: true });
      }

      if (interaction.commandName === "criar-canal") {
        const name = interaction.options.getString("nome", true)
          .toLowerCase()
          .trim()
          .replace(/\s+/g, "-")
          .replace(/[^a-z0-9-_]/g, "")
          .slice(0, 90);

        if (!name) {
          return interaction.reply({ content: "Escolha um nome válido para o canal.", ephemeral: true });
        }

        const type = interaction.options.getString("tipo", true) === "voz"
          ? ChannelType.GuildVoice
          : ChannelType.GuildText;

        const channel = await interaction.guild.channels.create({
          name,
          type,
          reason: `Canal criado por ${interaction.user.tag} usando o ZYRO BOT`
        });

        return interaction.reply({
          content: `✅ Canal ${channel} criado com sucesso!`,
          ephemeral: true
        });
      }

      if (interaction.commandName === "ticket-painel") {
        const embed = new EmbedBuilder()
          .setColor(0x25b8c5)
          .setTitle("🎫 Central de atendimento")
          .setDescription("Precisa de ajuda? Clique no botão abaixo para abrir um ticket privado com a equipe.");

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId("zyro_open_ticket")
            .setLabel("Abrir ticket")
            .setEmoji("🎫")
            .setStyle(ButtonStyle.Primary)
        );

        await interaction.channel.send({ embeds: [embed], components: [row] });
        return interaction.reply({ content: "✅ Painel de tickets publicado!", ephemeral: true });
      }
    }

    if (interaction.isButton()) {
      if (interaction.customId === "zyro_open_ticket") {
        const existing = interaction.guild.channels.cache.find(channel =>
          channel.type === ChannelType.GuildText &&
          channel.topic === `zyro-ticket:${interaction.user.id}`
        );

        if (existing) {
          return interaction.reply({ content: `Você já tem um ticket aberto: ${existing}`, ephemeral: true });
        }

        const supportRoleId = process.env.SUPPORT_ROLE_ID;
        const permissionOverwrites = [
          { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
          {
            id: interaction.user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory
            ]
          },
          {
            id: client.user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ManageChannels,
              PermissionFlagsBits.ReadMessageHistory
            ]
          }
        ];

        if (supportRoleId) {
          permissionOverwrites.push({
            id: supportRoleId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory
            ]
          });
        }

        const ticket = await interaction.guild.channels.create({
          name: `ticket-${interaction.user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 90),
          type: ChannelType.GuildText,
          topic: `zyro-ticket:${interaction.user.id}`,
          permissionOverwrites,
          reason: `Ticket aberto por ${interaction.user.tag}`
        });

        const closeRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId("zyro_close_ticket")
            .setLabel("Fechar ticket")
            .setEmoji("🔒")
            .setStyle(ButtonStyle.Danger)
        );

        await ticket.send({
          content: `${interaction.user} seu atendimento foi aberto! Explique como podemos ajudar.`,
          components: [closeRow]
        });

        return interaction.reply({ content: `🎫 Seu ticket foi criado: ${ticket}`, ephemeral: true });
      }

      if (interaction.customId === "zyro_close_ticket") {
        const isTicket = interaction.channel?.topic?.startsWith("zyro-ticket:");
        if (!isTicket) {
          return interaction.reply({ content: "Este botão só funciona em um canal de ticket.", ephemeral: true });
        }

        const ownerId = interaction.channel.topic.split(":")[1];
        const isOwner = interaction.user.id === ownerId;
        const isStaff = interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels);
        const hasSupportRole = process.env.SUPPORT_ROLE_ID &&
          interaction.member.roles?.cache?.has(process.env.SUPPORT_ROLE_ID);

        if (!isOwner && !isStaff && !hasSupportRole) {
          return interaction.reply({ content: "Você não tem permissão para fechar este ticket.", ephemeral: true });
        }

        await interaction.reply({ content: "🔒 Ticket será fechado em 5 segundos." });
        setTimeout(() => interaction.channel.delete("Ticket fechado").catch(console.error), 5000);
      }
    }
  } catch (error) {
    console.error(error);
    const message = "Ocorreu um erro ao executar essa ação. Confira as permissões do bot e tente novamente.";
    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: message, ephemeral: true }).catch(() => {});
    }
  }
});

(async () => {
  try {
    await registerCommands();
    await client.login(process.env.DISCORD_TOKEN);
  } catch (error) {
    console.error("Não foi possível iniciar o ZYRO BOT:", error);
    process.exit(1);
  }
})();
