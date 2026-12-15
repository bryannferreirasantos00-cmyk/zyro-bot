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
  SlashCommandBuilder
} = require("discord.js");

// ==================================
// CONFIGURAÇÕES
// ==================================

const required = ["DISCORD_TOKEN", "CLIENT_ID", "GUILD_ID"];

for (const key of required) {
  if (!process.env[key]) {
    console.error(`Falta configurar ${key} no arquivo .env`);
    process.exit(1);
  }
}

const CONFIG_PATH = path.join(__dirname, "ticket-config.json");

let ticketConfig = {
  titulo: "🎫 CENTRAL DE ATENDIMENTO",
  descricao: "Precisa de ajuda? Clique no botão abaixo para abrir um ticket privado.",
  botao: "Abrir ticket",
  categoriaId: null,
  cargoSuporteId: null
};

try {
  if (fs.existsSync(CONFIG_PATH)) {
    ticketConfig = {
      ...ticketConfig,
      ...JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"))
    };
  }
} catch (error) {
  console.error("Erro ao carregar configuração dos tickets:", error);
}

function salvarConfig() {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(ticketConfig, null, 2));
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// ==================================
// COMANDOS
// ==================================

const commands = [

  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Verifica se o ZYRO BOT está online."),

  new SlashCommandBuilder()
    .setName("ajuda")
    .setDescription("Mostra todos os comandos do ZYRO BOT."),

  new SlashCommandBuilder()
    .setName("criar-canal")
    .setDescription("Cria um canal de texto ou voz.")
    .addStringOption(option =>
      option.setName("nome")
        .setDescription("Nome do canal")
        .setRequired(true)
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
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  new SlashCommandBuilder()
    .setName("configurar-ticket")
    .setDescription("Altera o título e a descrição do painel.")
    .addStringOption(option =>
      option.setName("titulo")
        .setDescription("Novo título do painel")
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("descricao")
        .setDescription("Nova descrição do painel")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  new SlashCommandBuilder()
    .setName("configurar-botao")
    .setDescription("Altera o nome do botão de abrir ticket.")
    .addStringOption(option =>
      option.setName("nome")
        .setDescription("Digite o novo nome do botão")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  new SlashCommandBuilder()
    .setName("limpar-canal")
    .setDescription("Escolhe um canal para apagar.")
    .addChannelOption(option =>
      option.setName("canal")
        .setDescription("Canal que deseja apagar")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  new SlashCommandBuilder()
    .setName("cargo")
    .setDescription("Entrega um cargo para um membro.")
    .addUserOption(option =>
      option.setName("membro")
        .setDescription("Membro que receberá o cargo")
        .setRequired(true)
    )
    .addRoleOption(option =>
      option.setName("cargo")
        .setDescription("Cargo que será entregue")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),

  // NOVOS COMANDOS
  new SlashCommandBuilder()
    .setName("banir")
    .setDescription("Bane um membro do servidor.")
    .addUserOption(option =>
      option.setName("membro").setDescription("Membro que será banido").setRequired(true)
    )
    .addStringOption(option =>
      option.setName("motivo").setDescription("Motivo do banimento").setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  new SlashCommandBuilder()
    .setName("expulsar")
    .setDescription("Expulsa um membro do servidor.")
    .addUserOption(option =>
      option.setName("membro").setDescription("Membro que será expulso").setRequired(true)
    )
    .addStringOption(option =>
      option.setName("motivo").setDescription("Motivo da expulsão").setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

  new SlashCommandBuilder()
    .setName("anunciar")
    .setDescription("Publica um anúncio em um canal.")
    .addChannelOption(option =>
      option.setName("canal")
        .setDescription("Canal onde será publicado")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("titulo").setDescription("Título do anúncio").setRequired(true)
    )
    .addStringOption(option =>
      option.setName("mensagem").setDescription("Texto do anúncio").setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  new SlashCommandBuilder()
    .setName("timeout")
    .setDescription("Aplica timeout em um membro.")
    .addUserOption(option =>
      option.setName("membro").setDescription("Membro que receberá timeout").setRequired(true)
    )
    .addIntegerOption(option =>
      option.setName("minutos")
        .setDescription("Duração em minutos (1 a 40320)")
        .setMinValue(1)
        .setMaxValue(40320)
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("motivo").setDescription("Motivo do timeout").setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  new SlashCommandBuilder()
    .setName("desbanir")
    .setDescription("Remove o banimento de um usuário pelo ID.")
    .addStringOption(option =>
      option.setName("id").setDescription("ID do usuário banido").setRequired(true)
    )
    .addStringOption(option =>
      option.setName("motivo").setDescription("Motivo do desbanimento").setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  new SlashCommandBuilder()
    .setName("aviso")
    .setDescription("Envia um aviso privado para um membro.")
    .addUserOption(option =>
      option.setName("membro").setDescription("Membro que receberá o aviso").setRequired(true)
    )
    .addStringOption(option =>
      option.setName("mensagem").setDescription("Texto do aviso").setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  new SlashCommandBuilder()
    .setName("servidor")
    .setDescription("Mostra informações do servidor."),

  new SlashCommandBuilder()
    .setName("configurar")
    .setDescription("Configura os principais recursos do servidor.")
    .addSubcommand(subcommand => subcommand
      .setName("tickets")
      .setDescription("Define o cargo e a categoria dos tickets privados.")
      .addRoleOption(option => option
        .setName("cargo")
        .setDescription("Único cargo que poderá ver e atender os tickets")
        .setRequired(true))
      .addChannelOption(option => option
        .setName("categoria")
        .setDescription("Categoria onde os canais privados serão criados")
        .addChannelTypes(ChannelType.GuildCategory)
        .setRequired(true)))
    .addSubcommand(subcommand => subcommand
      .setName("nome-servidor")
      .setDescription("Altera o nome do servidor.")
      .addStringOption(option => option
        .setName("nome")
        .setDescription("Novo nome do servidor")
        .setMaxLength(100)
        .setRequired(true)))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)

].map(command => command.toJSON());// ==================================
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

  console.log("✅ Comandos registrados no servidor.");
}

// ==================================
// BOT ONLINE
// ==================================

client.once("clientReady", () => {
  console.log(`🤖 ZYRO BOT conectado como ${client.user.tag}`);
});

// ==================================
// INTERAÇÕES
// ==================================

client.on("interactionCreate", async interaction => {
  try {

    if (interaction.isChatInputCommand()) {

      // PING
      if (interaction.commandName === "ping") {
        return interaction.reply({
          content: "🏓 Pong! O ZYRO BOT está online.",
          ephemeral: true
        });
      }

      // AJUDA
      if (interaction.commandName === "ajuda") {
        const embed = new EmbedBuilder()
          .setColor(0x25b8c5)
          .setTitle("🤖 ZYRO BOT - CENTRAL DE COMANDOS")
          .setDescription([
            "🏓 `/ping` — verifica se o bot está online.",
            "📚 `/ajuda` — mostra os comandos.",
            "➕ `/criar-canal` — cria canais de texto ou voz.",
            "🎫 `/ticket-painel` — publica o painel de tickets.",
            "⚙️ `/configurar-ticket` — altera título e descrição.",
            "🔘 `/configurar-botao` — altera o nome do botão.",
            "🗑️ `/limpar-canal` — apaga um canal com confirmação.",
            "🎖️ `/cargo` — entrega um cargo para um membro.",
            "🔨 `/banir` — bane um membro.",
            "👢 `/expulsar` — expulsa um membro.",
            "📢 `/anunciar` — publica um anúncio.",
            "🔇 `/timeout` — aplica timeout em um membro.",
            "♻️ `/desbanir` — remove um banimento pelo ID.",
            "⚠️ `/aviso` — envia um aviso privado.",
            "📊 `/servidor` — mostra informações do servidor.",
            "⚙️ `/configurar tickets` — define cargo e categoria dos tickets privados.",
            "🏷️ `/configurar nome-servidor` — altera o nome do servidor."
          ].join("\n"))
          .setFooter({
            text: "ZYRO BOT • Sistema de gerenciamento"
          });

        return interaction.reply({
          embeds: [embed],
          ephemeral: true
        });
      }

      // CRIAR CANAL
      if (interaction.commandName === "criar-canal") {
        if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageChannels)) {
          return interaction.reply({
            content: "❌ Você não tem permissão para criar canais.",
            ephemeral: true
          });
        }

        const nome = interaction.options.getString("nome", true)
          .trim()
          .toUpperCase()
          .replace(/\s+/g, "-")
          .slice(0, 100);

        if (!nome) {
          return interaction.reply({
            content: "❌ Escolha um nome válido.",
            ephemeral: true
          });
        }

        const tipo =
          interaction.options.getString("tipo", true) === "voz"
            ? ChannelType.GuildVoice
            : ChannelType.GuildText;

        const canal = await interaction.guild.channels.create({
          name: nome,
          type: tipo,
          reason: `Canal criado por ${interaction.user.tag}`
        });

        return interaction.reply({
          content: `✅ Canal ${canal} criado com sucesso!`,
          ephemeral: true
        });
      }

      // CONFIGURAR TICKET
      if (interaction.commandName === "configurar-ticket") {
        if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageChannels)) {
          return interaction.reply({
            content: "❌ Você não tem permissão para configurar os tickets.",
            ephemeral: true
          });
        }

        const titulo = interaction.options.getString("titulo", true).trim();
        const descricao = interaction.options.getString("descricao", true).trim();

        if (!titulo || !descricao) {
          return interaction.reply({
            content: "❌ O título e a descrição não podem ficar vazios.",
            ephemeral: true
          });
        }

        if (titulo.length > 256 || descricao.length > 4000) {
          return interaction.reply({
            content: "❌ O título deve ter até 256 caracteres e a descrição até 4000.",
            ephemeral: true
          });
        }

        ticketConfig.titulo = titulo;
        ticketConfig.descricao = descricao;
        salvarConfig();

        return interaction.reply({
          content: "✅ Título e descrição do ticket atualizados!",
          ephemeral: true
        });
      }

      // CONFIGURAR BOTÃO
      if (interaction.commandName === "configurar-botao") {
        if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageChannels)) {
          return interaction.reply({
            content: "❌ Você não tem permissão para configurar o botão.",
            ephemeral: true
          });
        }

        const nome = interaction.options.getString("nome", true).trim();

        if (!nome || nome.length > 80) {
          return interaction.reply({
            content: "❌ O nome precisa ter entre 1 e 80 caracteres.",
            ephemeral: true
          });
        }

        ticketConfig.botao = nome;
        salvarConfig();

        return interaction.reply({
          content: `✅ Nome do botão alterado para: **${nome}**`,
          ephemeral: true
        });
      }

      // CARGO
      if (interaction.commandName === "cargo") {
        if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageRoles)) {
          return interaction.reply({
            content: "❌ Você não tem permissão para entregar cargos.",
            ephemeral: true
          });
        }

        const membro = interaction.options.getMember("membro");
        const cargo = interaction.options.getRole("cargo");

        if (!membro) {
          return interaction.reply({
            content: "❌ Membro não encontrado.",
            ephemeral: true
          });
        }

        const botMember = await interaction.guild.members.fetchMe();

        if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
          return interaction.reply({
            content: "❌ Preciso da permissão Gerenciar Cargos.",
            ephemeral: true
          });
        }

        if (
          cargo.managed ||
          cargo.position >= botMember.roles.highest.position
        ) {
          return interaction.reply({
            content: "❌ Meu cargo precisa estar acima do cargo escolhido.",
            ephemeral: true
          });
        }

        if (membro.roles.cache.has(cargo.id)) {
          return interaction.reply({
            content: `ℹ️ ${membro} já possui o cargo ${cargo}.`,
            ephemeral: true
          });
        }

        await membro.roles.add(cargo);

        return interaction.reply({
          content: `✅ O cargo ${cargo} foi entregue para ${membro}!`,
          ephemeral: true
        });
      }      // LIMPAR CANAL
      if (interaction.commandName === "limpar-canal") {
        if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageChannels)) {
          return interaction.reply({
            content: "❌ Você não tem permissão para apagar canais.",
            ephemeral: true
          });
        }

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
          content: `⚠️ Tem certeza que deseja apagar ${canal}?`,
          components: [row],
          ephemeral: true
        });
      }

      // PAINEL DE TICKETS
      if (interaction.commandName === "ticket-painel") {
        if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageChannels)) {
          return interaction.reply({
            content: "❌ Você não tem permissão para publicar o painel.",
            ephemeral: true
          });
        }

        const embed = new EmbedBuilder()
          .setColor(0x25b8c5)
          .setTitle(ticketConfig.titulo)
          .setDescription(ticketConfig.descricao);

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId("zyro_open_ticket")
            .setLabel(ticketConfig.botao || "Abrir ticket")
            .setEmoji("🎫")
            .setStyle(ButtonStyle.Primary)
        );

        await interaction.channel.send({
          embeds: [embed],
          components: [row]
        });

        return interaction.reply({
          content: "✅ Painel de tickets publicado!",
          ephemeral: true
        });
      }

      // BANIR MEMBRO
      if (interaction.commandName === "banir") {
        const usuario = interaction.options.getUser("membro", true);
        const motivo = interaction.options.getString("motivo") || "Não informado";

        if (!interaction.memberPermissions.has(PermissionFlagsBits.BanMembers)) {
          return interaction.reply({
            content: "❌ Você não tem permissão para banir membros.",
            ephemeral: true
          });
        }

        const botMember = await interaction.guild.members.fetchMe();
        if (!botMember.permissions.has(PermissionFlagsBits.BanMembers)) {
          return interaction.reply({
            content: "❌ Preciso da permissão Banir Membros.",
            ephemeral: true
          });
        }

        const membro = await interaction.guild.members.fetch(usuario.id).catch(() => null);
        if (membro && !membro.bannable) {
          return interaction.reply({
            content: "❌ Não consigo banir esse membro. Verifique a hierarquia dos cargos.",
            ephemeral: true
          });
        }

        await interaction.guild.members.ban(usuario.id, {
          reason: `${motivo} | Por: ${interaction.user.tag}`
        });

        return interaction.reply({
          content: `🔨 **${usuario.tag}** foi banido. Motivo: ${motivo}`,
          ephemeral: true
        });
      }

      // EXPULSAR MEMBRO
      if (interaction.commandName === "expulsar") {
        const usuario = interaction.options.getUser("membro", true);
        const motivo = interaction.options.getString("motivo") || "Não informado";

        if (!interaction.memberPermissions.has(PermissionFlagsBits.KickMembers)) {
          return interaction.reply({
            content: "❌ Você não tem permissão para expulsar membros.",
            ephemeral: true
          });
        }

        const membro = await interaction.guild.members.fetch(usuario.id).catch(() => null);
        if (!membro) {
          return interaction.reply({
            content: "❌ Esse usuário não está no servidor.",
            ephemeral: true
          });
        }

        if (!membro.kickable) {
          return interaction.reply({
            content: "❌ Não consigo expulsar esse membro. Verifique a hierarquia dos cargos.",
            ephemeral: true
          });
        }

        await membro.kick(`${motivo} | Por: ${interaction.user.tag}`);

        return interaction.reply({
          content: `👢 **${usuario.tag}** foi expulso. Motivo: ${motivo}`,
          ephemeral: true
        });
      }

      // ANUNCIAR
      if (interaction.commandName === "anunciar") {
        const canal = interaction.options.getChannel("canal", true);
        const titulo = interaction.options.getString("titulo", true);
        const mensagem = interaction.options.getString("mensagem", true);

        if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageMessages)) {
          return interaction.reply({
            content: "❌ Você não tem permissão para gerenciar mensagens.",
            ephemeral: true
          });
        }

        const permissoes = canal.permissionsFor(client.user);
        if (!permissoes?.has(PermissionFlagsBits.SendMessages) ||
            !permissoes?.has(PermissionFlagsBits.EmbedLinks)) {
          return interaction.reply({
            content: "❌ Preciso das permissões Enviar Mensagens e Incorporar Links nesse canal.",
            ephemeral: true
          });
        }

        const embed = new EmbedBuilder()
          .setColor(0x25b8c5)
          .setTitle(titulo)
          .setDescription(mensagem)
          .setFooter({ text: `Anúncio por ${interaction.user.tag}` })
          .setTimestamp();

        await canal.send({ embeds: [embed] });

        return interaction.reply({
          content: `✅ Anúncio publicado em ${canal}!`,
          ephemeral: true
        });
      }

      // TIMEOUT
      if (interaction.commandName === "timeout") {
        const usuario = interaction.options.getUser("membro", true);
        const minutos = interaction.options.getInteger("minutos", true);
        const motivo = interaction.options.getString("motivo") || "Não informado";

        if (!interaction.memberPermissions.has(PermissionFlagsBits.ModerateMembers)) {
          return interaction.reply({
            content: "❌ Você não tem permissão para moderar membros.",
            ephemeral: true
          });
        }

        const membro = await interaction.guild.members.fetch(usuario.id).catch(() => null);
        if (!membro) {
          return interaction.reply({
            content: "❌ Esse usuário não está no servidor.",
            ephemeral: true
          });
        }

        if (!membro.moderatable) {
          return interaction.reply({
            content: "❌ Não consigo aplicar timeout nesse membro. Verifique a hierarquia dos cargos.",
            ephemeral: true
          });
        }

        await membro.timeout(minutos * 60 * 1000, `${motivo} | Por: ${interaction.user.tag}`);

        return interaction.reply({
          content: `🔇 **${usuario.tag}** recebeu timeout por ${minutos} minuto(s). Motivo: ${motivo}`,
          ephemeral: true
        });
      }

      // DESBANIR
      if (interaction.commandName === "desbanir") {
        const id = interaction.options.getString("id", true).trim();
        const motivo = interaction.options.getString("motivo") || "Não informado";

        if (!interaction.memberPermissions.has(PermissionFlagsBits.BanMembers)) {
          return interaction.reply({
            content: "❌ Você não tem permissão para desbanir usuários.",
            ephemeral: true
          });
        }

        if (!/^\d{17,20}$/.test(id)) {
          return interaction.reply({
            content: "❌ Informe um ID válido do Discord.",
            ephemeral: true
          });
        }

        const ban = await interaction.guild.bans.fetch(id).catch(() => null);
        if (!ban) {
          return interaction.reply({
            content: "❌ Esse usuário não está banido.",
            ephemeral: true
          });
        }

        await interaction.guild.members.unban(id, `${motivo} | Por: ${interaction.user.tag}`);

        return interaction.reply({
          content: `♻️ **${ban.user.tag}** foi desbanido. Motivo: ${motivo}`,
          ephemeral: true
        });
      }      // AVISO PRIVADO
      if (interaction.commandName === "aviso") {
        const usuario = interaction.options.getUser("membro", true);
        const mensagem = interaction.options.getString("mensagem", true);

        if (!interaction.memberPermissions.has(PermissionFlagsBits.ModerateMembers)) {
          return interaction.reply({
            content: "❌ Você não tem permissão para enviar avisos.",
            ephemeral: true
          });
        }

        try {
          await usuario.send({
            embeds: [
              new EmbedBuilder()
                .setColor(0xf1c40f)
                .setTitle(`⚠️ Aviso • ${interaction.guild.name}`)
                .setDescription(mensagem)
                .setTimestamp()
            ]
          });
        } catch (error) {
          return interaction.reply({
            content: "❌ Não consegui enviar a DM. O usuário pode estar com mensagens privadas bloqueadas.",
            ephemeral: true
          });
        }

        return interaction.reply({
          content: `✅ Aviso enviado por mensagem privada para **${usuario.tag}**.`,
          ephemeral: true
        });
      }

      // CONFIGURAR SERVIDOR E TICKETS
      if (interaction.commandName === "configurar") {
        if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
          return interaction.reply({
            content: "❌ Você precisa da permissão Gerenciar Servidor.",
            ephemeral: true
          });
        }

        const subcommand = interaction.options.getSubcommand();

        if (subcommand === "tickets") {
          const cargo = interaction.options.getRole("cargo", true);
          const categoria = interaction.options.getChannel("categoria", true);
          const botMember = await interaction.guild.members.fetchMe();

          if (!botMember.permissions.has(PermissionFlagsBits.ManageChannels)) {
            return interaction.reply({
              content: "❌ Preciso da permissão Gerenciar Canais.",
              ephemeral: true
            });
          }

          ticketConfig.cargoSuporteId = cargo.id;
          ticketConfig.categoriaId = categoria.id;
          salvarConfig();

          return interaction.reply({
            content: `✅ Tickets configurados!
Cargo autorizado: ${cargo}
Categoria dos tickets: **${categoria.name}**

Somente quem abriu o ticket, esse cargo e a equipe com Gerenciar Canais poderão ver o canal.`,
            ephemeral: true
          });
        }

        if (subcommand === "nome-servidor") {
          const nome = interaction.options.getString("nome", true).trim();
          if (!nome) {
            return interaction.reply({ content: "❌ Informe um nome válido.", ephemeral: true });
          }
          await interaction.guild.setName(nome, `Alterado por ${interaction.user.tag} via /configurar`);
          return interaction.reply({ content: `✅ Nome do servidor alterado para **${nome}**.`, ephemeral: true });
        }
      }

      // INFORMAÇÕES DO SERVIDOR
      if (interaction.commandName === "servidor") {
        const guild = interaction.guild;
        const dono = await guild.fetchOwner();

        const embed = new EmbedBuilder()
          .setColor(0x25b8c5)
          .setTitle(`📊 ${guild.name}`)
          .setThumbnail(guild.iconURL({ size: 256 }))
          .addFields(
            { name: "👑 Dono", value: dono.user.tag, inline: true },
            { name: "👥 Membros", value: String(guild.memberCount), inline: true },
            { name: "📝 Canais", value: String(guild.channels.cache.size), inline: true },
            { name: "🎭 Cargos", value: String(guild.roles.cache.size), inline: true },
            { name: "🆔 ID", value: guild.id, inline: true },
            { name: "📅 Criado em", value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true }
          )
          .setFooter({ text: "ZYRO BOT • Informações do servidor" });

        return interaction.reply({
          embeds: [embed],
          ephemeral: true
        });
      }
    }    // ==================================
    // BOTÕES
    // ==================================

    if (interaction.isButton()) {

      // CANCELAR EXCLUSÃO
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

      // CONFIRMAR EXCLUSÃO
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

        const canal = await interaction.guild.channels.fetch(channelId);

        if (!canal) {
          return interaction.update({
            content: "❌ Canal não encontrado.",
            components: []
          });
        }

        const permissoes = canal.permissionsFor(client.user);

        if (!permissoes?.has(PermissionFlagsBits.ManageChannels)) {
          return interaction.reply({
            content: "❌ O bot não tem permissão para apagar este canal.",
            ephemeral: true
          });
        }

        await canal.delete("Exclusão confirmada pelo ZYRO BOT");

        return interaction.update({
          content: "✅ Canal apagado com sucesso!",
          components: []
        });
      }

      // ABRIR TICKET PRIVADO
      if (interaction.customId === "zyro_open_ticket") {
        await interaction.deferReply({ ephemeral: true });

        const supportRoleId = ticketConfig.cargoSuporteId || process.env.SUPPORT_ROLE_ID;

        if (!supportRoleId) {
          return interaction.editReply(
            "❌ Configure o SUPPORT_ROLE_ID no arquivo .env."
          );
        }

        const supportRole = await interaction.guild.roles
          .fetch(supportRoleId)
          .catch(() => null);

        if (!supportRole) {
          return interaction.editReply(
            "❌ Não encontrei o cargo de suporte configurado no .env."
          );
        }

        const botMember = await interaction.guild.members.fetchMe();

        if (!botMember.permissions.has(PermissionFlagsBits.ManageChannels)) {
          return interaction.editReply(
            "❌ Preciso da permissão Gerenciar Canais para criar tickets."
          );
        }

        const channels = await interaction.guild.channels.fetch();

        const existing = channels.find(channel =>
          channel &&
          channel.type === ChannelType.GuildText &&
          channel.topic === `zyro-ticket:${interaction.user.id}`
        );

        if (existing) {
          return interaction.editReply(
            `❌ Você já tem um ticket aberto: ${existing}`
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

        const nomeTicket = `cheat-${interaction.user.username}`
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, "")
          .slice(0, 80) + `-${interaction.user.id.slice(-4)}`;

        const ticket = await interaction.guild.channels.create({
          name: nomeTicket,
          type: ChannelType.GuildText,
          parent: ticketConfig.categoriaId || interaction.channel.parentId || undefined,
          position: interaction.channel.position + 1,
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

        return interaction.editReply(
          `🎫 Seu ticket privado foi criado: ${ticket}`
        );
      }

      // FECHAR TICKET
      if (interaction.customId === "zyro_close_ticket") {
        const isTicket = interaction.channel?.topic?.startsWith("zyro-ticket:");

        if (!isTicket) {
          return interaction.reply({
            content: "❌ Este botão só funciona em um ticket.",
            ephemeral: true
          });
        }

        const ownerId = interaction.channel.topic.split(":")[1];
        const isOwner = interaction.user.id === ownerId;

        const isStaff = interaction.memberPermissions?.has(
          PermissionFlagsBits.ManageChannels
        );

        const member = await interaction.guild.members.fetch(interaction.user.id);

        const hasSupportRole = Boolean(
          (ticketConfig.cargoSuporteId || process.env.SUPPORT_ROLE_ID) &&
          member.roles.cache.has(ticketConfig.cargoSuporteId || process.env.SUPPORT_ROLE_ID)
        );

        if (!isOwner && !isStaff && !hasSupportRole) {
          return interaction.reply({
            content: "❌ Você não tem permissão para fechar este ticket.",
            ephemeral: true
          });
        }

        await interaction.reply({
          content: "🔒 Ticket será fechado em 5 segundos."
        });

        setTimeout(() => {
          interaction.channel.delete("Ticket fechado").catch(console.error);
        }, 5000);
      }
    }

  } catch (error) {
    console.error("Erro na interação:", error);

    if (
      interaction.isRepliable() &&
      !interaction.replied &&
      !interaction.deferred
    ) {
      await interaction.reply({
        content: "❌ Ocorreu um erro. Confira as permissões do bot.",
        ephemeral: true
      }).catch(() => {});
    } else if (interaction.deferred && !interaction.replied) {
      await interaction.editReply(
        "❌ Ocorreu um erro. Confira as permissões do bot."
      ).catch(() => {});
    }
  }
});

// ==================================
// INICIAR BOT
// ==================================

(async () => {
  try {
    await registerCommands();
    await client.login(process.env.DISCORD_TOKEN);
  } catch (error) {
    console.error("Não foi possível iniciar o ZYRO BOT:", error);
    process.exit(1);
  }
})();