import { useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useApp, t, openResource, go } from "./store";
import { message } from "./model";
const resources = {
  sober: "Sober · VinegarHQ",
  trouble: "Sober · FAQ",
  flatpak: "Flatpak · Flathub",
  fuse: "AppImage · FUSE",
  webview: "Microsoft WebView2",
  status: "Roblox Status",
  roblox: "Roblox Player",
  support: "Roblox Support",
  release: "GitHub Releases",
  issue: "GitHub Issues",
};
function guides() {
  return [
    {
      group: 0,
      resource: "release",
      codes: [],
      title: t("Qual arquivo devo baixar?", "Which file should I download?"),
      body: t(
        "No Windows x64, execute o .exe. No Linux Mint ou Ubuntu x64, abra o .deb no instalador de pacotes ou escolha o AppImage portátil. Confira o SHA256SUMS.txt da mesma versão. Se o hash divergir, descarte o arquivo e baixe novamente.",
        "On Windows x64 run the .exe. On Linux Mint or Ubuntu x64 open the .deb with the package installer or choose the portable AppImage. Compare the hash against SHA256SUMS.txt for that release. If it differs, discard the file and download again.",
      ),
    },
    {
      group: 0,
      resource: "webview",
      codes: ["window"],
      title: t(
        "Windows abre uma janela branca ou fecha sozinho",
        "Blank window or startup crash on Windows",
      ),
      body: t(
        "Feche o Nexstrap. Instale ou repare o Microsoft Edge WebView2 Runtime Evergreen x64 e reinicie o launcher. Se continuar, atualize o Windows e o driver gráfico.",
        "Close Nexstrap. Install or repair Microsoft Edge WebView2 Evergreen Runtime x64, then reopen the launcher. If it persists, update Windows and the graphics driver.",
      ),
    },
    {
      group: 0,
      resource: "release",
      codes: [],
      title: t(
        "SmartScreen ou assinatura desconhecida",
        "SmartScreen or unknown publisher",
      ),
      body: t(
        "Confira a origem e o hash do instalador. Um certificado local pode não ser reconhecido em outro PC. Se não conseguir verificar a origem, pare a instalação. Mantenha o antivírus e o SmartScreen ativos.",
        "Check the installer source and hash. Other PCs may not recognize a local certificate. Stop if you cannot verify the source. Keep antivirus and SmartScreen enabled.",
      ),
    },
    {
      group: 0,
      resource: "flatpak",
      codes: [],
      title: t(
        "Linux Mint ou Ubuntu recusa o .deb",
        "Linux Mint or Ubuntu rejects the .deb",
      ),
      body: t(
        "Verifique se o sistema é x86-64. Atualize os índices no Gerenciador de Atualizações e abra o arquivo pelo instalador de pacotes para resolver as dependências, incluindo Flatpak. Se a versão da distribuição for incompatível, tente o AppImage.",
        "Check for an x86-64 system. Refresh package lists in Update Manager and open the file with the package installer to resolve dependencies including Flatpak. If your distribution version is incompatible, try the AppImage.",
      ),
    },
    {
      group: 0,
      resource: "fuse",
      codes: [],
      title: t(
        "AppImage não abre ou pede FUSE",
        "AppImage will not open or asks for FUSE",
      ),
      body: t(
        "Em Propriedades → Permissões, permita executar o arquivo. Se faltar libfuse.so.2, instale a biblioteca FUSE 2 da distribuição. No Ubuntu 24.04 o pacote é libfuse2t64. Mantenha o FUSE 3 instalado.",
        "Allow execution in Properties → Permissions. For missing libfuse.so.2, install your distribution’s FUSE 2 library. Ubuntu 24.04 calls it libfuse2t64. Keep FUSE 3 installed.",
      ),
    },
    {
      group: 1,
      resource: "flatpak",
      codes: ["flatpak"],
      title: t(
        "Flatpak ausente ou Flathub indisponível",
        "Flatpak missing or Flathub unavailable",
      ),
      body: t(
        "Escolha sua distribuição no guia do Flathub. Instale o Flatpak e configure o repositório. Reinicie a sessão, abra o Nexstrap e clique em Atualizar. Use Instalar Sober se necessário.",
        "Select your distribution in the Flathub guide. Install Flatpak and configure its repository. Sign back in, reopen Nexstrap and refresh. Select Install Sober if needed.",
      ),
    },
    {
      group: 1,
      resource: "sober",
      codes: ["sober_install"],
      title: t(
        "Sober não instalado ou download interrompido",
        "Sober missing or download interrupted",
      ),
      body: t(
        "Confira a conexão e reserve vários GB para o aplicativo e os runtimes. Em Jogos, clique em Instalar Sober. Se falhar novamente, siga o guia oficial e atualize o Nexstrap. Abra o Sober para concluir a configuração do Roblox.",
        "Check your connection and allow several GB for the app and runtimes. In Games select Install Sober. If it fails again follow the official guide and refresh Nexstrap. Open Sober to finish Roblox setup.",
      ),
    },
    {
      group: 1,
      resource: "trouble",
      codes: [],
      title: t(
        "Incompatible Kernel Configuration · DMI no WSL 2",
        "Incompatible Kernel Configuration · DMI on WSL 2",
      ),
      body: t(
        "O Sober precisa de dados do firmware. Verifique se /sys/class/dmi/id existe. No WSL 2 testado, CONFIG_DMIID, CONFIG_DMI_SYSFS e CONFIG_FW_CFG_SYSFS ativos não forneceram esses dados. Reinstalar o Sober não corrige isso. Use o Roblox para Windows ou teste um Linux que exponha DMI.",
        "Sober needs firmware data. Check for /sys/class/dmi/id. In our WSL 2 test, enabling CONFIG_DMIID, CONFIG_DMI_SYSFS and CONFIG_FW_CFG_SYSFS did not expose this data. Reinstalling Sober will not fix that. Use Roblox for Windows or test Linux with DMI available.",
      ),
    },
    {
      group: 1,
      resource: "sober",
      codes: [],
      title: t(
        "Tela preta, Vulkan, OpenGL ou CPU incompatível",
        "Black screen, Vulkan, OpenGL or incompatible CPU",
      ),
      body: t(
        "Confira os requisitos de CPU e kernel no guia do Sober. Atualize o driver da GPU pelo sistema e os runtimes com flatpak update. Reinicie a sessão e teste o Sober diretamente. Uma GPU virtual pode ter recursos limitados.",
        "Check Sober’s CPU and kernel requirements. Update the GPU driver through your system and runtimes with flatpak update. Sign back in and try Sober directly. Virtual GPUs may have limited features.",
      ),
    },
    {
      group: 2,
      resource: "roblox",
      codes: ["protocol"],
      title: t(
        "Roblox ausente ou protocolo incorreto no Windows",
        "Roblox missing or incorrect Windows protocol",
      ),
      body: t(
        "Instale o Roblox Player oficial na mesma conta do Windows. Abra uma experiência pelo site e aceite abrir o Roblox. Volte e clique em Atualizar. Se o protocolo ainda apontar para outra versão, reinstale o Player oficial.",
        "Install the official Roblox Player under the same Windows account. Launch an experience from the site and allow Roblox to open. Return and refresh. If the protocol still points to another version, reinstall the official Player.",
      ),
    },
    {
      group: 2,
      resource: "status",
      codes: ["launch"],
      title: t(
        "Jogo não abre, desconecta ou não entra na partida",
        "Game fails to launch, disconnects or cannot join",
      ),
      body: t(
        "Confira o estado dos serviços. Teste outra experiência pública e abra o Player ou o Sober diretamente. Se o problema ocorrer em ambos os testes, verifique sua conexão e as atualizações do cliente.",
        "Check service status. Test another public experience and open Player or Sober directly. If both tests fail, check your connection and client updates.",
      ),
    },
    {
      group: 2,
      resource: "support",
      codes: ["link"],
      title: t(
        "Link inválido, login ou acesso negado à experiência",
        "Invalid link, sign-in or experience access denied",
      ),
      body: t(
        "No Windows, use o ID numérico do lugar ou um link público roblox.com/games/ sem parâmetros. No Linux, escolha a experiência dentro do Sober. Confira a conta e as restrições de acesso. Nunca envie senhas ou cookies ao suporte.",
        "On Windows enter the numeric place ID or a public roblox.com/games/ link without parameters. On Linux select the experience inside Sober. Check account and access restrictions. Never send passwords or cookies to support.",
      ),
    },
    {
      group: 3,
      resource: null,
      codes: ["busy", "conflict", "same"],
      title: t(
        "Jogo ativo ou versão do arquivo alterada",
        "Game running or file changed",
      ),
      body: t(
        "Feche o jogo, aguarde o fim do processo e clique em Atualizar. Confira a versão detectada e revise as diferenças antes de aplicar. Se nada mudou, não é preciso gravar novamente.",
        "Close the game, wait for the process to exit and refresh. Check the detected version and review differences before applying. If nothing changed, no write is needed.",
      ),
    },
    {
      group: 3,
      resource: null,
      codes: ["path", "access", "write", "large"],
      title: t(
        "Acesso negado, disco cheio ou gravação bloqueada",
        "Access denied, disk full or write blocked",
      ),
      body: t(
        "Confira espaço livre e permissões da sua conta. Use a pasta original do jogo, sem links simbólicos. Se o arquivo ultrapassa o limite, preserve uma cópia e revise o conteúdo antes de editar. Não force a gravação.",
        "Check disk space and account permissions. Use the original game folder without symlinks. If the file exceeds the limit, preserve a copy and review it before editing. Do not force a write.",
      ),
    },
    {
      group: 3,
      resource: null,
      codes: ["pair", "grass", "unsupported", "name", "invalid"],
      title: t(
        "Perfil inválido, texturas, grama ou FPS sem efeito",
        "Invalid profile, textures, grass or unchanged FPS",
      ),
      body: t(
        "Use um nome único. Para texturas, ative a substituição e escolha um valor. Ajuste juntas as duas distâncias de grama. No Windows, aplique e reinicie o jogo. O Roblox pode ignorar opções. No Sober, a edição de FastFlags está desativada.",
        "Use a unique name. Enable texture override and choose a value. Set both grass distances together. On Windows apply and restart the game. Roblox may ignore options. FastFlag editing is disabled for Sober.",
      ),
    },
    {
      group: 3,
      resource: null,
      codes: ["damaged", "rollback", "full", "json", "prefs", "history"],
      title: t(
        "Backup inválido, JSON corrompido ou limite de cópias",
        "Invalid backup, corrupt JSON or backup limit",
      ),
      body: t(
        "Preserve o arquivo atual e as cópias antes de tentar restaurar. Escolha um backup válido da mesma versão. Se atingir 40 cópias, remova em Ajustes apenas as dispensáveis. Confira preferências e histórico antes de salvar novamente.",
        "Preserve the current file and backups before restoring. Choose a valid backup for the same version. At 40 copies remove only unneeded ones in Settings. Review preferences and history before saving again.",
      ),
    },
    {
      group: 3,
      resource: "issue",
      codes: [],
      title: t(
        "Outro erro ou falha de comunicação local",
        "Other error or local communication failure",
      ),
      body: t(
        "Reabra o Nexstrap. Em Diagnóstico, anote a versão, o sistema, os erros recentes e os passos para reproduzir. Ao relatar um problema no GitHub, retire dados pessoais, tokens e caminhos privados.",
        "Reopen Nexstrap. In Diagnostics note the version, operating system, recent errors and reproduction steps. Remove personal information, tokens and private paths before reporting on GitHub.",
      ),
    },
  ] as const;
}
const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export default function Problems() {
  const { data, error, busy } = useApp();
  const [query, search] = useState("");
  const [filter, choose] = useState(-1);
  const groups = [
    t("Instalação", "Installation"),
    "Linux · Sober",
    "Roblox",
    t("Configuração", "Settings"),
  ];
  const labels = [t("Todos", "All"), ...groups];
  const game = data!.game;
  const recent = [game.status, ...data!.errors];
  if (data!.damaged) recent.push("damaged");
  if (game.status === "missing")
    recent.push(game.name.includes("Sober") ? "sober_install" : "protocol");
  const items = guides()
    .map((item, id) => {
      const terms = [
        item.title,
        item.body,
        groups[item.group],
        ...item.codes.map((code) => code + " " + message(code, t)),
      ].join(" ");
      return {
        ...item,
        id,
        terms: normalize(terms),
        suggested: item.codes.some(
          (code) => recent.includes(code) || error === message(code, t),
        ),
      };
    })
    .filter(
      (item) =>
        (filter === -1 || item.group === filter) &&
        normalize(query)
          .trim()
          .split(/\s+/)
          .every((word) => item.terms.includes(word)),
    )
    .sort((a, b) => Number(b.suggested) - Number(a.suggested));
  return (
    <section className="solutions">
      <div className="between flex-wrap">
        <input
          type="search"
          aria-label={t("Buscar problemas", "Search issues")}
          placeholder={t(
            "Buscar erro, DMI, instalação, FPS…",
            "Search errors, DMI, setup, FPS…",
          )}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <button onClick={() => go(7)}>
          {t("Ver diagnóstico", "View diagnostics")}
        </button>
      </div>
      <div className="row flex-wrap">
        {labels.map((label, i) => (
          <button
            key={i}
            aria-pressed={filter === i - 1}
            onClick={() => choose(i - 1)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="muted" role="status">
        {items.length} {t("resultado(s)", "result(s)")}
      </p>
      {!items.length && (
        <button
          onClick={() => {
            search("");
            choose(-1);
          }}
        >
          {t("Limpar filtros", "Clear filters")}
        </button>
      )}
      {items.map(({ title, body, group, id, resource, suggested }) => (
        <details key={id}>
          <summary>
            <span>
              <small>
                {suggested ? t("Sugestão · ", "Suggested · ") : ""}
                {groups[group]}
              </small>
              {title}
            </span>
            <ChevronDown aria-hidden />
          </summary>
          <p>{body}</p>
          {resource && (
            <button disabled={busy} onClick={() => openResource(resource)}>
              {resources[resource]}
              <ArrowUpRight aria-hidden />
            </button>
          )}
        </details>
      ))}
    </section>
  );
}
