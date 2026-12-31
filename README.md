# Nexstrap

## Problemas na instalação

Abra **Problemas** no menu lateral para pesquisar sintomas e mensagens de erro. A seção também sugere soluções com base no diagnóstico local. Se o launcher ainda não abre, comece por estes passos.

- **Windows** — use o [instalador x64 do Nexstrap](https://github.com/alxzyc/nexstrap/releases/latest). Se a janela ficar em branco, instale ou repare o [WebView2 Evergreen](https://developer.microsoft.com/en-us/microsoft-edge/webview2/). Para corrigir o protocolo do jogo, reinstale o [Roblox Player](https://www.roblox.com/download).
- **Linux** — abra o DEB com o instalador de pacotes ou permita a execução do AppImage. Se faltar uma biblioteca, consulte o [guia do FUSE](https://docs.appimage.org/user-guide/troubleshooting/fuse.html). Verifique também a configuração do [Flatpak](https://flatpak.org/setup/) e os [requisitos do Sober](https://vinegarhq.org/Sober/Installation.html).
- **Partidas** — confira o [estado dos serviços do Roblox](https://status.roblox.com/) antes de reinstalar.

## Instalação do Sober na versão em desenvolvimento

Na primeira abertura no Linux, o Nexstrap verifica se o Sober está instalado para o usuário ou para o sistema. Se faltar, baixa o Sober e os runtimes do Flathub para o usuário atual. O download pode ocupar vários GB. O DEB declara o Flatpak como dependência. Para AppImage, instale o Flatpak antes de abrir. Se o download falhar, use **Instalar Sober** para tentar novamente. O primeiro acesso ao Roblox ainda exige a configuração do Sober. No WSL 2 testado, a ausência das tabelas DMI impede a partida.

## Sobre o projeto

Launcher desktop experimental para Roblox, com perfis locais, diagnóstico de instalação, medição de CPU/RAM e backups por versão. Aplicativo independente, sem vínculo com Roblox Corporation. O Windows é a plataforma principal. No Ubuntu 24.04, a descoberta e a abertura do Sober foram verificadas em X11 virtual. A partida em Linux ainda requer validação.

## Perfil Extreme no Windows

Para testar, feche o Player, inclusive pela bandeja. Selecione **Gráficos → Selecionar Extreme**, revise os seis valores e use **Aplicar com backup**. O perfil solicita texturas mínimas, MSAA de uma amostra, nível gráfico 1 e distâncias de grama zero. A qualidade visual cai. Em **Início**, “Gravado nesta versão” confirma igualdade com o arquivo. “Lido pelo Player” requer evidência correspondente no log com monitoramento ativo. Nenhum desses estados garante ganho de FPS.

Veja [medições na Empty Baseplate](docs/BENCHMARK-0.2.md). Para desfazer, feche o jogo e restaure a cópia em **Diagnóstico**. Selecionar outro perfil por si só não desfaz a gravação.

## Primeiros passos

1. Abra o Nexstrap. Em **Jogos**, confira se o Player e o protocolo foram encontrados. Se necessário, use o link de instalação oficial e atualize.
2. Em **Perfis**, selecione um modelo ou duplique para personalizar. A seleção não altera o jogo.
3. Em **Gráficos**, revise as diferenças e a pasta de versão com o Player fechado. Valores “Padrão do jogo” removem somente as chaves gerenciadas. Aplique apenas se desejar testar. O efeito no cliente é experimental.
4. Em **Diagnóstico**, restaure uma cópia da mesma versão. O histórico de sessões cobre apenas o período observado com o aplicativo aberto.

## Desenvolvimento

Para compilar no Ubuntu 24.04 x64, execute `bash scripts/linux-setup.sh` e depois `bash scripts/linux-release.sh`. Com WSL 2 ativo no Windows, `.\scripts\wsl-build.ps1` importa uma distribuição isolada e copia os pacotes para `artifacts/0.2.0/linux-x64`. A validação automática abre as janelas em Xvfb e verifica a descoberta do Flatpak. Uma sessão gráfica com aceleração 3D é necessária para testar o jogo no Sober.

Use Node 24 LTS ou 26, npm, Rust estável com rustfmt e Clippy e os [pré-requisitos do Tauri 2](https://v2.tauri.app/start/prerequisites/). Windows usa MSVC com SDK e WebView2 na CI. Linux requer WebKitGTK 4.1. Execute na raiz.

```sh
npm ci
npm run tauri -- dev
```

O servidor Vite isolado não tem acesso ao IPC. Para instalar o frontend em um build desktop utilize `npm run tauri -- build --bundles nsis` no Windows ou `npm run tauri -- build --bundles deb,appimage` no Linux. Veja [testes](docs/TESTING.md) e [estado da entrega](docs/PROGRESS.md).

## Dados e limites

Ajustes, histórico e backups ficam em `app_local_data_dir()` (raiz local do usuário com o identificador aplicado uma única vez). No Windows, `%LOCALAPPDATA%\app.nexstrap.desktop`. Exportações solicitadas vão para Downloads. Perfis usam JSON com `name` e `flags`. O editor FastFlags recebe apenas o objeto de chaves. Há um limite de 64 KiB por importação. Não há login próprio, atualização automática, registro de protocolo ou instalação silenciosa do jogo.

[Compatibilidade](docs/COMPATIBILITY.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Segurança](docs/SECURITY.md) · [Contribuição](CONTRIBUTING.md)

Distribuição pública e licença do projeto aguardam aprovação do responsável.
