# Verificação

## Ambiente

Siga o README para um clone novo. Neste PC a instalação global do Rust MSVC estava incompleta. Use PowerShell na raiz com `. .\scripts\portable.ps1` antes de compilar. O script altera somente a sessão. A pasta local ignorada contém rustup GNU 1.101.0, Cargo e WinLibs x64 GCC 16.2.0 MSVCRT. O LLVM-MinGW inicial falhou com as bibliotecas do GCC. A combinação com linker autocontido falhou no build script do Tauri. O GCC completo resolveu essa etapa. O objeto default-manifest.o do GCC portátil foi renomeado para default-manifest.o.inactive apenas nessa cópia para preservar o manifesto Tauri com controles comuns. Sem o manifesto Tauri o teste retornava 0xc0000139.

## Comandos

```sh
npm ci
npm run lint
npx prettier --check src
npm test
npm run build
npm audit
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo clippy --manifest-path src-tauri/Cargo.toml --locked --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml --locked
cargo build --manifest-path src-tauri/Cargo.toml --locked --release --features custom-protocol
npm run tauri -- bundle --bundles nsis --no-sign
```

Feche o executável da pasta de build antes de empacotar. Ele pode impedir o patch de tipo do Tauri. Na entrega local, uma cópia do executável e de WebView2Loader.dll foi empacotada em CARGO_TARGET_DIR isolado. Para testar a versão portátil, mantenha a DLL ao lado do executável e use WebView2 instalado. Confira SHA256SUMS.txt com Get-FileHash. A soma comprova integridade relativa ao manifesto local, não autoria.

## Evidências da versão 0.1

- Windows 10.0.19045 x64, Node 26.13.1 e npm 11.20.0. 13 testes Rust e 16 Vitest passaram. O teste nativo leu hardware e processos reais. A fixture de sessão monitora o próprio processo de teste. Nenhum teste grava no Player.
- ESLint, Prettier, rustfmt, Clippy com avisos tratados como erro, TypeScript e Vite passaram. Entrada JS de 78,15 kB gzip. npm audit retornou zero vulnerabilidades. Triagem local do Cargo.lock contra a base RustSec com 75 combinações aviso/versão e comparação de intervalos semver não encontrou correspondência vulnerável. A triagem não substitui cargo audit, previsto na CI.
- Build release com 11.735.040 bytes. Janela executada e dados visíveis. Um intervalo de 23,04 s sem jogo consumiu 0,109 s de CPU no processo principal, cerca de 0,47% de um núcleo. Ao final, working set de 40,2 MiB e memória privada de 11,3 MiB. WebView2 e processos auxiliares excluídos. Amostra curta, sem controle sobre interação. Não representa o custo total.
- Metas provisórias para regressão do host em repouso de menos de 1% de um núcleo e 65 MiB de working set após aquecimento. Medir pelo menos três execuções de cinco minutos, incluindo filhos separadamente, antes de assumir orçamento definitivo. Comparações de jogo exigem mesma versão, mapa, resolução, cena, tempo e carga de fundo. Registrar métricas indisponíveis como tais.

## Verificação da versão 0.2

Em Windows, 17 testes Rust e 17 Vitest passaram. Repetidos lint, Clippy, formatação, build de produção e npm audit. Consulte BENCHMARK-0.2.md. A janela foi fechada e o monitor distinguiu a bandeja. Ao testar o caminho do handler, uma mistura de barras invertidas e normais causou falso negativo, coberto por regressão de comparação por componentes. O teste de rollback injeta verificação malsucedida após gravar e confere os bytes anteriores.

## Matriz de aceite manual para regressão

Em conta de teste sem dados privados, comparar ausência e presença do Player. Validar URL pública, link recusado, jogo já em execução, alteração da versão e aplicativo minimizado. Revisar interface em janela mínima, alto DPI, teclado, movimento reduzido, inglês e português. Usar instalação descartável para aplicar uma configuração com backup, fechar, reabrir, confirmar restauração byte a byte e testar falta de permissão. Exercitar instalador e desinstalação em VM limpa. Executar matriz Linux conforme ROADMAP.md. Nunca publicar um diagnóstico sem revisar seu conteúdo.
