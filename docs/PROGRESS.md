# Nexstrap 0.2.0 · 30/12/2026 UTC

Fase 09, prévia local Windows x64. Ver [medição real](BENCHMARK-0.2.md), [compatibilidade](COMPATIBILITY.md) e [ambiente](TESTING.md). Sem publicação ou instalação global. Foram gerados ZIP portátil, NSIS sem assinatura e SHA256SUMS.txt em artifacts/0.2.0. O ZIP foi extraído e comparado byte a byte via SHA-256. Aplicativo portátil executado no Windows 10.

| Área | Estado | Evidência |
|---|---|---|
| Descoberta e abertura Windows | VERIFIED | Player oficial 0.751.0.7511608. Conferidos assinatura, handler e caminho do processo. Menu aberto por roblox: e Empty Baseplate por ID 6888797 via Nexstrap. Cópia Bloxstrap permaneceu intacta. |
| Sessões e GPU | VERIFIED | Windows marcou o jogo encerrado apesar do auxiliar --launch-to-tray. Sessão real com 29 amostras em 141 s, 28 leituras 3D. PDH exibiu 212 MiB de memória dedicada. |
| Extreme | VERIFIED | Perfil selecionado e aplicado na instalação oficial pelo fluxo de backup. O log do Player registrou os seis valores. A versão final reconheceu a leitura na tela e a revisão d945eab7. Backup marcado missing porque não havia arquivo antes. |
| Ganho em outros jogos | UNVERIFIED | Texturas mais simples e menos memória gráfica dedicada na cena avaliada. Sem FPS medido ou confirmação isolada de cada flag. |
| Configuração | TESTED | Criação de backup e escrita reais. Restauração exata, falha pós-gravação com rollback e corrupção cobertas em diretórios temporários. |
| Perfil, idioma e distribuição | TESTED | 17 testes Rust + 17 Vitest, lint, formatadores, Clippy, tsc, build e npm audit sem alertas. Instalador gerado, não executado. |
| Linux e Sober | TESTED | Ubuntu 24.04 em Xvfb, descoberta e janela inicial do Sober confirmadas. Partida Linux pendente. |
| Publicação e atualização | BLOCKED | Licença, chaves, assinatura e canal aguardam definição. |
| Recursos | UNSUPPORTED | Limite externo de FPS, temperatura, bandeja própria, autostart e Store. |

Arquivos-chave em src-tauri/src incluem game.rs para protocolos, janelas e evidência local, gpu.rs para PDH, telemetry.rs para sessões, config.rs para transações. Frontend em src/model.ts, Library.tsx, System.tsx e main.tsx. O utilitário manual examples/player_probe.rs aceita um ID público ou home e sem argumento só descreve a instalação. Não o execute como teste automatizado.

Prioridade seguinte é separar os efeitos com ensaios A/B alternados em processos frios, medir FPS com o contador nativo e revalidar após atualização. Ampliar cobertura de troca de versões, layouts não padrão e execução Linux. Nunca usar arquivos de jogo reais como fixtures.

Preparação Linux: comparação de caminhos Win32 e sua asserção de regressão condicionadas ao Windows. A matriz Ubuntu prepara DEB e AppImage. Neste host, WSL não disponibilizou distribuição. O monitor passou a percorrer a lista de processos uma vez por amostra. Os 17 testes nativos passaram. Certificado local de desenvolvimento emitido para a entrega local-signed.
Executável e NSIS assinados localmente com certificado autoassinado de desenvolvimento.
Linux: descoberta do Sober por usuário e sistema, diagnóstico de Flatpak ausente e verificação do player_probe na CI Ubuntu. 18 testes Rust e 17 Vitest passaram no Windows. Assinaturas CMS do executável e instalador conferidas com a chave local. A cadeia depende da confiança do Windows no certificado autoassinado.
Certificado em CurrentUser/Root apenas. Ambos os EXEs local-signed retornaram Valid. Diagnóstico Linux x86_64 musl compilado e ELF verificado em artifacts/0.2.0/linux-x64. CI ampliada com teste da janela do DEB no Xvfb. Execução Ubuntu, Wayland e Sober pendentes de ambiente Linux.
Ambiente Ubuntu 24.04: scripts/linux-setup.sh prepara dependências e Sober. scripts/linux-release.sh gera DEB e AppImage, testa as janelas extraídas e consulta o adaptador. Sintaxe Bash validada. Pacote de fontes em .local/nexstrap-linux-source.tar.gz para extrair no sistema de arquivos Linux. Ativação do WSL iniciada. CI Ubuntu configurada para verificar o AppImage e a descoberta real do Sober.
WSL 2 solicitado. Windows registrou LxssManager e vmcompute em pending.xml. Imagem Ubuntu 24.04 amd64 baixada com SHA-256 conferido. Após reiniciar, executar scripts/wsl-build.ps1. Primeiro envio main confirmado. Acompanhar Actions 52811005542.
31/12/2026. Revisão 4b240fb com GitHub Actions 52971645377 aprovado em Windows, Ubuntu e RustSec. Janelas DEB e AppImage verificadas no Ubuntu. Teste 52971918854 confirmou descoberta do Sober 35a8fca4190d e janela via Xvfb. Windows abriu a experiência 6888797 no Player oficial. WSL local bloqueado pelo evento 44 do Hyper-V durante o boot. Release 505386688 em rascunho com EXE de assinatura local, DEB, AppImage e SHA256SUMS conferidos.
