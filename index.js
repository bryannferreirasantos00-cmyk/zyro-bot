
require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");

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
  SlashCommandBuilder,
  StringSelectMenuBuilder
} = require("discord.js");

// ==================================
// CONFIGURAÇÕES
// ==================================

const required = ["DISCORD_TOKEN", "CLIENT_ID", "GUILD_ID"];

for (const key of required) {
  if (!process.env[key]) {
    console.error(`Falta configurar ${key} no .env`);
    process.exit(1);
  }
}

const SUPPORT_ROLE_ID = process.env.SUPPORT_ROLE_ID || "1581711020877947031";
const ENTRADAS_CHANNEL_ID = "1581744907692023858";
const SAIDAS_CHANNEL_ID = "1582421816595718275";

const CONFIG_PATH = path.join(__dirname, "ticket-config.json");

let ticketConfig = {
  titulo: "💙 ZYRO SENSI | CENTRAL DE ATENDIMENTO",
  descricao: "Escolha abaixo o tipo de atendimento que deseja.",
  botao: "Abrir ticket",
  pack: {
    titulo: "📦 ZYRO SENSI | PACK ANDROID",
    descricao: "Quer comprar o Pack Android ou tirar dúvidas? Selecione uma opção abaixo."
  },
  fps120: {
    titulo: "🚀 ZYRO SENSI | 120 FPS",
    descricao: "Quer comprar o método 120 FPS ou tirar dúvidas? Selecione uma opção abaixo."
  }
};

try {
  if (fs.existsSync(CONFIG_PATH)) {
    const savedConfig = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));

    ticketConfig = {
      ...ticketConfig,
      ...savedConfig,
      pack: {
        ...ticketConfig.pack,
        ...(savedConfig.pack || {})
      },
      fps120: {
        ...ticketConfig.fps120,
        ...(savedConfig.fps120 || {})
      }
    };
  }
} catch (error) {
  console.error("Erro ao carregar configurações:", error);
}

function salvarConfig() {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(ticketConfig, null, 2));
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ]
});

// ==================================
// COMANDOS
// ==================================

const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Verifica se o bot está online."),

  new SlashCommandBuilder()
    .setName("ajuda")
    .setDescription("Mostra os comandos do bot."),

  new SlashCommandBuilder()
    .setName("criar-canal")
    .setDescription("Cria um canal.")
    .addStringOption(o =>
      o.setName("nome").setDescription("Nome do canal").setRequired(true)
    )
    .addStringOption(o =>
      o.setName("tipo").setDescription("Tipo do canal").setRequired(true)
        .addChoices(
          { name: "Texto", value: "texto" },
          { name: "Voz", value: "voz" }
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  new SlashCommandBuilder()
    .setName("ticket-painel")
    .setDescription("Publica o painel de tickets.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  new SlashCommandBuilder()
    .setName("configurar-ticket")
    .setDescription("Altera o painel de tickets.")
    .addStringOption(o =>
      o.setName("titulo").setDescription("Título").setRequired(true)
    )
    .addStringOption(o =>
      o.setName("descricao").setDescription("Descrição").setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  new SlashCommandBuilder()
    .setName("configurar-botao")
    .setDescription("Altera o nome do botão.")
    .addStringOption(o =>
      o.setName("nome").setDescription("Novo nome").setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  new SlashCommandBuilder()
    .setName("limpar-canal")
    .setDescription("Apaga um canal.")
    .addChannelOption(o =>
      o.setName("canal").setDescription("Canal").setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  new SlashCommandBuilder()
    .setName("cargo")
    .setDescription("Entrega um cargo.")
    .addUserOption(o =>
      o.setName("membro").setDescription("Membro").setRequired(true)
    )
    .addRoleOption(o =>
      o.setName("cargo").setDescription("Cargo").setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),

  new SlashCommandBuilder()
    .setName("banir")
    .setDescription("Bane um membro.")
    .addUserOption(o =>
      o.setName("membro").setDescription("Membro").setRequired(true)
    )
    .addStringOption(o =>
      o.setName("motivo").setDescription("Motivo")
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  new SlashCommandBuilder()
    .setName("expulsar")
    .setDescription("Expulsa um membro.")
    .addUserOption(o =>
      o.setName("membro").setDescription("Membro").setRequired(true)
    )
    .addStringOption(o =>
      o.setName("motivo").setDescription("Motivo")
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

  new SlashCommandBuilder()
    .setName("anunciar")
    .setDescription("Publica um anúncio.")
    .addChannelOption(o =>
      o.setName("canal").setDescription("Canal")
        .addChannelTypes(ChannelType.GuildText).setRequired(true)
    )
    .addStringOption(o =>
      o.setName("titulo").setDescription("Título").setRequired(true)
    )
    .addStringOption(o =>
      o.setName("mensagem").setDescription("Mensagem").setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  new SlashCommandBuilder()
    .setName("timeout")
    .setDescription("Aplica timeout.")
    .addUserOption(o =>
      o.setName("membro").setDescription("Membro").setRequired(true)
    )
    .addIntegerOption(o =>
      o.setName("minutos").setDescription("Minutos")
        .setMinValue(1).setMaxValue(40320).setRequired(true)
    )
    .addStringOption(o =>
      o.setName("motivo").setDescription("Motivo")
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  new SlashCommandBuilder()
    .setName("desbanir")
    .setDescription("Desbane um usuário.")
    .addStringOption(o =>
      o.setName("id").setDescription("ID do usuário").setRequired(true)
    )
    .addStringOption(o =>
      o.setName("motivo").setDescription("Motivo")
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  new SlashCommandBuilder()
    .setName("aviso")
    .setDescription("Envia um aviso privado.")
    .addUserOption(o =>
      o.setName("membro").setDescription("Membro").setRequired(true)
    )
    .addStringOption(o =>
      o.setName("mensagem").setDescription("Mensagem").setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  new SlashCommandBuilder()
    .setName("servidor")
    .setDescription("Mostra informações do servidor."),

  new SlashCommandBuilder()
    .setName("painel-pack")
    .setDescription("Publica o painel de atendimento do Pack Android.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  new SlashCommandBuilder()
    .setName("painel-120fps")
    .setDescription("Publica o painel de atendimento do 120 FPS.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  new SlashCommandBuilder()
    .setName("configurar-pack")
    .setDescription("Altera título e descrição do painel Pack.")
    .addStringOption(o => o.setName("titulo").setDescription("Título do painel").setRequired(true))
    .addStringOption(o => o.setName("descricao").setDescription("Descrição do painel").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  new SlashCommandBuilder()
    .setName("configurar-120fps")
    .setDescription("Altera título e descrição do painel 120 FPS.")
    .addStringOption(o => o.setName("titulo").setDescription("Título do painel").setRequired(true))
    .addStringOption(o => o.setName("descricao").setDescription("Descrição do painel").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
].map(command => command.toJSON());

// ==================================
// REGISTRAR COMANDOS
// ==================================

async function registerCommands() {
  const rest = new REST({ version: "10" })
    .setToken(process.env.DISCORD_TOKEN);

  await rest.put(
    Routes.applicationGuildCommands(
      process.env.CLIENT_ID,
      process.env.GUILD_ID
    ),
    { body: commands }
  );

  console.log("✅ Comandos registrados!");
}

// ==================================
// BOT ONLINE
// ==================================

client.once("clientReady", () => {
  console.log(`🤖 ZYRO BOT online: ${client.user.tag}`);
});

// ==================================
// ENTRADAS
// ==================================

client.on("guildMemberAdd", async member => {
  try {
    const canal = await member.guild.channels
      .fetch(ENTRADAS_CHANNEL_ID).catch(() => null);

    if (!canal || !canal.isTextBased()) return;

    const embed = new EmbedBuilder()
      .setColor(0x2ecc71)
      .setTitle("📥 NOVO MEMBRO!")
      .setDescription(
        `Olá ${member}! Bem-vindo(a) ao **${member.guild.name}**! 💙`
      )
      .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: "👤 Usuário", value: member.user.tag, inline: true },
        { name: "👥 Membros", value: String(member.guild.memberCount), inline: true }
      )
      .setTimestamp();

    await canal.send({ embeds: [embed] });
  } catch (error) {
    console.error("Erro na entrada:", error);
  }
});

// ==================================
// SAÍDAS
// ==================================

client.on("guildMemberRemove", async member => {
  try {
    const canal = await member.guild.channels
      .fetch(SAIDAS_CHANNEL_ID).catch(() => null);

    if (!canal || !canal.isTextBased()) return;

    const embed = new EmbedBuilder()
      .setColor(0xe74c3c)
      .setTitle("📤 MEMBRO SAIU")
      .setDescription(
        `**${member.user.tag}** saiu do servidor **${member.guild.name}**.`
      )
      .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
      .addFields({
        name: "👥 Membros",
        value: String(member.guild.memberCount)
      })
      .setTimestamp();

    await canal.send({ embeds: [embed] });
  } catch (error) {
    console.error("Erro na saída:", error);
  }
});

// ==================================
// INTERAÇÕES
// ==================================

client.on("interactionCreate", async interaction => {
  try {

    // ==================================
    // COMANDOS SLASH
    // ==================================

    if (interaction.isChatInputCommand()) {

      const command = interaction.commandName;

      if (command === "ping") {
        return interaction.reply({
          content: "🏓 Pong! ZYRO BOT está online.",
          ephemeral: true
        });
      }

      if (command === "ajuda") {
        const embed = new EmbedBuilder()
          .setColor(0x25b8c5)
          .setTitle("🤖 ZYRO BOT | COMANDOS")
          .setDescription([
            "`/ping` — Verifica o bot",
            "`/ajuda` — Lista de comandos",
            "`/criar-canal` — Cria canal",
            "`/ticket-painel` — Painel geral de tickets",
            "`/painel-pack` — Painel Pack Android",
            "`/painel-120fps` — Painel 120 FPS",
            "`/configurar-pack` — Configura painel Pack",
            "`/configurar-120fps` — Configura painel 120 FPS",
            "`/configurar-ticket` — Configura painel geral",
            "`/configurar-botao` — Configura botão",
            "`/limpar-canal` — Apaga canal",
            "`/cargo` — Entrega cargo",
            "`/banir` — Bane membro",
            "`/expulsar` — Expulsa membro",
            "`/anunciar` — Faz anúncio",
            "`/timeout` — Aplica timeout",
            "`/desbanir` — Desbane usuário",
            "`/aviso` — Envia aviso",
            "`/servidor` — Informações do servidor"
          ].join("\n"));

        return interaction.reply({ embeds: [embed], ephemeral: true });
      }

      if (command === "criar-canal") {
        const nome = interaction.options.getString("nome", true)
          .trim().toLowerCase().replace(/\s+/g, "-").slice(0, 100);

        const tipo = interaction.options.getString("tipo", true) === "voz"
          ? ChannelType.GuildVoice
          : ChannelType.GuildText;

        const canal = await interaction.guild.channels.create({
          name: nome,
          type: tipo
        });

        return interaction.reply({
          content: `✅ Canal criado: ${canal}`,
          ephemeral: true
        });
      }

      if (command === "configurar-pack" || command === "configurar-120fps") {
        const chave = command === "configurar-pack" ? "pack" : "fps120";
        ticketConfig[chave].titulo = interaction.options.getString("titulo", true);
        ticketConfig[chave].descricao = interaction.options.getString("descricao", true);
        salvarConfig();

        return interaction.reply({
          content: `✅ Painel ${chave === "pack" ? "Pack Android" : "120 FPS"} configurado! As opções de seleção foram mantidas.`,
          ephemeral: true
        });
      }

      if (command === "configurar-ticket") {
        ticketConfig.titulo = interaction.options.getString("titulo", true);
        ticketConfig.descricao = interaction.options.getString("descricao", true);
        salvarConfig();

        return interaction.reply({
          content: "✅ Painel atualizado!",
          ephemeral: true
        });
      }

      if (command === "configurar-botao") {
        ticketConfig.botao = interaction.options.getString("nome", true);
        salvarConfig();

        return interaction.reply({
          content: "✅ Nome do botão atualizado!",
          ephemeral: true
        });
      }

      if (command === "cargo") {
        const membro = await interaction.guild.members.fetch(
          interaction.options.getUser("membro", true).id
        );
        const cargo = interaction.options.getRole("cargo", true);

        const botMember = await interaction.guild.members.fetchMe();

        if (cargo.position >= botMember.roles.highest.position) {
          return interaction.reply({
            content: "❌ Meu cargo precisa estar acima do cargo escolhido.",
            ephemeral: true
          });
        }

        await membro.roles.add(cargo);

        return interaction.reply({
          content: `✅ Cargo ${cargo} entregue para ${membro}.`,
          ephemeral: true
        });
      }

      if (command === "limpar-canal") {
        const canal = interaction.options.getChannel("canal", true);

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`zyro_delete_confirm:${interaction.user.id}:${canal.id}`)
            .setLabel("Confirmar exclusão")
            .setStyle(ButtonStyle.Danger),
          new ButtonBuilder()
            .setCustomId(`zyro_delete_cancel:${interaction.user.id}`)
            .setLabel("Cancelar")
            .setStyle(ButtonStyle.Secondary)
        );

        return interaction.reply({
          content: `⚠️ Deseja apagar ${canal}?`,
          components: [row],
          ephemeral: true
        });
      }

      // PAINEL DE TICKETS

      if (command === "painel-pack" || command === "painel-120fps") {
        const isPack = command === "painel-pack";
        const config = isPack ? ticketConfig.pack : ticketConfig.fps120;

        const menu = new StringSelectMenuBuilder()
          .setCustomId(isPack ? "zyro_pack_select" : "zyro_120fps_select")
          .setPlaceholder(isPack ? "Selecione uma opção sobre o Pack" : "Selecione uma opção sobre o 120 FPS")
          .addOptions(
            {
              label: "Comprar",
              description: isPack ? "Quero comprar o Pack Android." : "Quero comprar o método 120 FPS.",
              value: isPack ? "pack_comprar" : "fps120_comprar",
              emoji: "🛒"
            },
            {
              label: "Dúvidas",
              description: isPack ? "Tenho dúvidas sobre o Pack Android." : "Tenho dúvidas sobre o 120 FPS.",
              value: isPack ? "pack_duvidas" : "fps120_duvidas",
              emoji: "❓"
            },
            {
              label: "Suporte",
              description: "Preciso de ajuda com este produto.",
              value: isPack ? "pack_suporte" : "fps120_suporte",
              emoji: "🛠️"
            }
          );

        const embed = new EmbedBuilder()
          .setColor(0x168BFF)
          .setTitle(config.titulo)
          .setDescription(`${config.descricao}\n\n🎫 **Selecione uma opção no menu abaixo.**`)
          .setFooter({ text: "ZYRO SENSI • Atendimento" });

        await interaction.channel.send({
          embeds: [embed],
          components: [new ActionRowBuilder().addComponents(menu)]
        });

        return interaction.reply({
          content: `✅ Painel ${isPack ? "Pack Android" : "120 FPS"} publicado com o menu de seleção!`,
          ephemeral: true
        });
      }

      if (command === "ticket-painel") {
        const embed = new EmbedBuilder()
          .setColor(0x168BFF)
          .setTitle(ticketConfig.titulo)
          .setDescription(
            `${ticketConfig.descricao}\n\n` +
            "🎫 **Selecione uma opção no menu abaixo.**"
          )
          .setFooter({ text: "ZYRO SENSI • Atendimento" });

        const menu = new StringSelectMenuBuilder()
          .setCustomId("zyro_ticket_select")
          .setPlaceholder("Selecione o tipo de atendimento")
          .addOptions(
            {
              label: "Suporte",
              description: "Preciso de ajuda com alguma coisa.",
              value: "suporte",
              emoji: "🛠️"
            },
            {
              label: "Compras",
              description: "Ajuda com pedidos e pagamentos.",
              value: "compras",
              emoji: "🛒"
            },
            {
              label: "Dúvidas gerais",
              description: "Tenho uma dúvida sobre o servidor.",
              value: "duvidas",
              emoji: "❓"
            }
          );

        const row = new ActionRowBuilder().addComponents(menu);

        await interaction.channel.send({
          embeds: [embed],
          components: [row]
        });

        return interaction.reply({
          content: "✅ Painel publicado!",
          ephemeral: true
        });
      }

      if (command === "banir") {
        const usuario = interaction.options.getUser("membro", true);
        const motivo = interaction.options.getString("motivo") || "Não informado";

        await interaction.guild.members.ban(usuario.id, { reason: motivo });

        return interaction.reply({
          content: `🔨 ${usuario.tag} foi banido. Motivo: ${motivo}`,
          ephemeral: true
        });
      }

      if (command === "expulsar") {
        const usuario = interaction.options.getUser("membro", true);
        const motivo = interaction.options.getString("motivo") || "Não informado";
        const membro = await interaction.guild.members.fetch(usuario.id);

        await membro.kick(motivo);

        return interaction.reply({
          content: `👢 ${usuario.tag} foi expulso.`,
          ephemeral: true
        });
      }

      if (command === "anunciar") {
        const canal = interaction.options.getChannel("canal", true);
        const titulo = interaction.options.getString("titulo", true);
        const mensagem = interaction.options.getString("mensagem", true);

        const embed = new EmbedBuilder()
          .setColor(0x168BFF)
          .setTitle(titulo)
          .setDescription(mensagem)
          .setTimestamp();

        await canal.send({ embeds: [embed] });

        return interaction.reply({
          content: `✅ Anúncio enviado em ${canal}.`,
          ephemeral: true
        });
      }

      if (command === "timeout") {
        const usuario = interaction.options.getUser("membro", true);
        const minutos = interaction.options.getInteger("minutos", true);
        const motivo = interaction.options.getString("motivo") || "Não informado";
        const membro = await interaction.guild.members.fetch(usuario.id);

        await membro.timeout(minutos * 60000, motivo);

        return interaction.reply({
          content: `🔇 ${usuario.tag} recebeu timeout por ${minutos} minuto(s).`,
          ephemeral: true
        });
      }

      if (command === "desbanir") {
        const id = interaction.options.getString("id", true).trim();
        const motivo = interaction.options.getString("motivo") || "Não informado";

        if (!/^\d{17,20}$/.test(id)) {
          return interaction.reply({
            content: "❌ ID inválido.",
            ephemeral: true
          });
        }

        await interaction.guild.members.unban(id, motivo);

        return interaction.reply({
          content: `♻️ Usuário ${id} desbanido.`,
          ephemeral: true
        });
      }

      if (command === "aviso") {
        const usuario = interaction.options.getUser("membro", true);
        const mensagem = interaction.options.getString("mensagem", true);

        await usuario.send({
          embeds: [
            new EmbedBuilder()
              .setColor(0xf1c40f)
              .setTitle(`⚠️ Aviso • ${interaction.guild.name}`)
              .setDescription(mensagem)
          ]
        });

        return interaction.reply({
          content: `✅ Aviso enviado para ${usuario.tag}.`,
          ephemeral: true
        });
      }

      if (command === "servidor") {
        const guild = interaction.guild;
        const dono = await guild.fetchOwner();

        const embed = new EmbedBuilder()
          .setColor(0x168BFF)
          .setTitle(`📊 ${guild.name}`)
          .setThumbnail(guild.iconURL({ size: 256 }))
          .addFields(
            { name: "👑 Dono", value: dono.user.tag, inline: true },
            { name: "👥 Membros", value: String(guild.memberCount), inline: true },
            { name: "📝 Canais", value: String(guild.channels.cache.size), inline: true }
          );

        return interaction.reply({ embeds: [embed], ephemeral: true });
      }
    }

    // ==================================
    // MENU DE SELEÇÃO DOS TICKETS
    // ==================================

    if (
      interaction.isStringSelectMenu() &&
      ["zyro_ticket_select", "zyro_pack_select", "zyro_120fps_select"].includes(interaction.customId)
    ) {
      await interaction.deferReply({ ephemeral: true });

      const tipos = {
        suporte: { nome: "suporte", titulo: "🛠️ SUPORTE" },
        compras: { nome: "compras", titulo: "🛒 COMPRAS" },
        duvidas: { nome: "duvidas", titulo: "❓ DÚVIDAS GERAIS" },
        pack_comprar: { nome: "pack-compra", titulo: "📦 COMPRA DO PACK ANDROID" },
        pack_duvidas: { nome: "pack-duvidas", titulo: "❓ DÚVIDAS SOBRE O PACK ANDROID" },
        pack_suporte: { nome: "pack-suporte", titulo: "🛠️ SUPORTE DO PACK ANDROID" },
        fps120_comprar: { nome: "120fps-compra", titulo: "🚀 COMPRA DO 120 FPS" },
        fps120_duvidas: { nome: "120fps-duvidas", titulo: "❓ DÚVIDAS SOBRE O 120 FPS" },
        fps120_suporte: { nome: "120fps-suporte", titulo: "🛠️ SUPORTE DO 120 FPS" }
      };

      const escolhido = tipos[interaction.values[0]];

      if (!escolhido) {
        return interaction.editReply("❌ Opção inválida.");
      }

      if (!SUPPORT_ROLE_ID) {
        return interaction.editReply(
          "❌ Configure SUPPORT_ROLE_ID no arquivo .env."
        );
      }

      const supportRole = await interaction.guild.roles
        .fetch(SUPPORT_ROLE_ID).catch(() => null);

      if (!supportRole) {
        return interaction.editReply("❌ Cargo de suporte não encontrado.");
      }

      const botMember = await interaction.guild.members.fetchMe();

      if (!botMember.permissions.has(PermissionFlagsBits.ManageChannels)) {
        return interaction.editReply(
          "❌ Preciso da permissão Gerenciar Canais."
        );
      }

      const channels = await interaction.guild.channels.fetch();

      const existing = channels.find(channel =>
        channel &&
        channel.type === ChannelType.GuildText &&
        channel.topic?.startsWith(`zyro-ticket:${interaction.user.id}`)
      );

      if (existing) {
        return interaction.editReply(
          `❌ Você já possui um ticket aberto: ${existing}`
        );
      }

      const permissionOverwrites = [
        {
          id: interaction.guild.id,
          deny: [PermissionFlagsBits.ViewChannel]
        },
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
        },
        {
          id: supportRole.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory
          ]
        }
      ];

      const nomeTicket = `ticket-${escolhido.nome}-${interaction.user.username}`
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, "-")
        .replace(/-+/g, "-")
        .slice(0, 85) + `-${interaction.user.id.slice(-4)}`;

      const ticket = await interaction.guild.channels.create({
        name: nomeTicket,
        type: ChannelType.GuildText,
        parent: interaction.channel.parentId || undefined,
        topic: `zyro-ticket:${interaction.user.id}`,
        permissionOverwrites,
        reason: `Ticket ${escolhido.nome} aberto por ${interaction.user.tag}`
      });

      const embedTicket = new EmbedBuilder()
        .setColor(0x168BFF)
        .setTitle(`💙 ZYRO SENSI | ${escolhido.titulo}`)
        .setDescription(
          `Olá ${interaction.user}!\n\n` +
          "Seu atendimento foi aberto com sucesso.\n" +
          "Nossa equipe irá atender você em breve.\n\n" +
          "🔒 Atendimento privado."
        )
        .setTimestamp();

      const ticketActions = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("zyro_assume_ticket")
          .setLabel("Assumir ticket")
          .setEmoji("🙋")
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId("zyro_close_ticket")
          .setLabel("Fechar ticket")
          .setEmoji("🔒")
          .setStyle(ButtonStyle.Danger)
      );

      await ticket.send({
        content: `${interaction.user} <@&${supportRole.id}>`,
        embeds: [embedTicket],
        components: [ticketActions]
      });

      return interaction.editReply(`🎫 Seu ticket foi criado: ${ticket}`);
    }

    // ==================================
    // BOTÕES
    // ==================================

    if (interaction.isButton()) {

      if (interaction.customId.startsWith("zyro_delete_cancel:")) {
        const ownerId = interaction.customId.split(":")[1];

        if (interaction.user.id !== ownerId) {
          return interaction.reply({
            content: "❌ Esta confirmação não pertence a você.",
            ephemeral: true
          });
        }

        return interaction.update({
          content: "❎ Exclusão cancelada!",
          components: []
        });
      }

      if (interaction.customId.startsWith("zyro_delete_confirm:")) {
        const [, ownerId, channelId] = interaction.customId.split(":");

        if (interaction.user.id !== ownerId) {
          return interaction.reply({
            content: "❌ Esta confirmação não pertence a você.",
            ephemeral: true
          });
        }

        if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageChannels)) {
          return interaction.reply({
            content: "❌ Você não tem permissão para apagar canais.",
            ephemeral: true
          });
        }

        const canal = await interaction.guild.channels
          .fetch(channelId).catch(() => null);

        if (!canal) {
          return interaction.update({
            content: "❌ Canal não encontrado.",
            components: []
          });
        }

        await canal.delete("Exclusão confirmada pelo ZYRO BOT");

        return interaction.update({
          content: "✅ Canal apagado com sucesso!",
          components: []
        });
      }

      // AÇÕES DOS TICKETS: SOMENTE EQUIPE PODE ASSUMIR OU FECHAR

      if (["zyro_assume_ticket", "zyro_close_ticket", "zyro_close_confirm", "zyro_close_cancel"].includes(interaction.customId)) {
        const channel = interaction.channel;
        const topic = channel?.topic || "";
        const isTicket = topic.startsWith("zyro-ticket:");

        if (!isTicket) {
          return interaction.reply({
            content: "❌ Este botão só funciona dentro de um ticket.",
            ephemeral: true
          });
        }

        const member = await interaction.guild.members.fetch(interaction.user.id);
        const isGuildOwner = interaction.guild.ownerId === interaction.user.id;
        const hasManageChannels = member.permissions.has(PermissionFlagsBits.ManageChannels);
        const hasSupportRole = Boolean(SUPPORT_ROLE_ID && member.roles.cache.has(SUPPORT_ROLE_ID));
        const canManageTicket = isGuildOwner || hasManageChannels || hasSupportRole;

        if (!canManageTicket) {
          return interaction.reply({
            content: "❌ Somente a equipe autorizada pode assumir ou fechar tickets.",
            ephemeral: true
          });
        }

        if (interaction.customId === "zyro_assume_ticket") {
          const parts = topic.split(":");
          const currentAssignee = parts[3] || null;

          if (currentAssignee) {
            return interaction.reply({
              content: currentAssignee === interaction.user.id
                ? "ℹ️ Você já assumiu este ticket."
                : `❌ Este ticket já foi assumido por <@${currentAssignee}>.`,
              ephemeral: true
            });
          }

          await channel.setTopic(`zyro-ticket:${parts[1]}:assigned:${interaction.user.id}`);

          const assignedEmbed = new EmbedBuilder()
            .setColor(0x2ecc71)
            .setDescription(`🙋 **Ticket assumido por ${interaction.user}.**
Este membro da equipe ficará responsável pelo atendimento.`)
            .setTimestamp();

          return interaction.reply({ embeds: [assignedEmbed] });
        }

        if (interaction.customId === "zyro_close_ticket") {
          const confirmRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setCustomId("zyro_close_confirm")
              .setLabel("Confirmar fechamento")
              .setEmoji("🔒")
              .setStyle(ButtonStyle.Danger),
            new ButtonBuilder()
              .setCustomId("zyro_close_cancel")
              .setLabel("Cancelar")
              .setStyle(ButtonStyle.Secondary)
          );

          return interaction.reply({
            content: "⚠️ Tem certeza de que deseja fechar este ticket? Somente a equipe pode confirmar.",
            components: [confirmRow],
            ephemeral: true
          });
        }

        if (interaction.customId === "zyro_close_cancel") {
          return interaction.update({
            content: "❎ Fechamento cancelado. O ticket continua aberto.",
            components: []
          });
        }

        if (interaction.customId === "zyro_close_confirm") {
          await interaction.update({
            content: "🔒 Ticket fechado pela equipe. O canal será excluído em 5 segundos.",
            components: []
          });

          setTimeout(() => {
            channel.delete(`Ticket fechado por ${interaction.user.tag}`).catch(console.error);
          }, 5000);
        }
      }
    }

  } catch (error) {
    console.error("Erro na interação:", error);

    if (interaction.isRepliable()) {
      const resposta = {
        content: "❌ Ocorreu um erro. Confira as permissões do bot.",
        ephemeral: true
      };

      if (interaction.deferred) {
        await interaction.editReply(resposta).catch(() => {});
      } else if (!interaction.replied) {
        await interaction.reply(resposta).catch(() => {});
      }
    }
  }
});

// ==================================
// LIGAR O BOT
// ==================================

(async () => {
  try {
    await registerCommands();
    await client.login(process.env.DISCORD_TOKEN);
  } catch (error) {
    console.error("Erro ao iniciar o ZYRO BOT:", error);
    process.exit(1);
  }
})();
