# Compatibilidade · revisão em 2026-12-30 UTC

| Área | Plataforma e referência | Implementação e evidência |
|---|---|---|
| Player | Windows · [instalação](https://en.help.roblox.com/hc/en-us/articles/204473560-How-to-Install-and-Play-Roblox), [Bloxstrap](https://github.com/bloxstraplabs/bloxstrap), [Corestrap](https://github.com/selvoxel/corestrap) | Procura Roblox/Versions/version- seguido de 16 hex em LocalAppData e Program Files. Confere MZ e nome do Player. Ausência observada na versão 0.1 e presença real na 0.2. O caminho do comando registrado precisa coincidir com uma pasta detectada. Múltiplas versões testadas com fixtures. Store, Studio e pastas de launchers alternativos não cobertos. |
| Início | Windows · [Deep links](https://create.roblox.com/docs/production/promotion/deeplinks) | Somente roblox: ou roblox://placeId=decimal reconstruído. ID e link público testados no parser. Abertura do menu e entrada na Empty Baseplate confirmadas no Windows. Sem registro de handler. |
| Configuração | Windows · [allowlist oficial](https://devforum.roblox.com/t/allowlist-for-local-client-configuration-via-fast-flags/3966569) | ClientSettings/ClientAppSettings.json por versão. Escrita e confirmação em log observadas no Player. Restauração testada em diretório temporário. Um update pode trocar a pasta. O handler pode selecionar outra instalação. Reconfira a versão após atualizar. |
| FPS e gráficos | Windows · mesma lista | FPS no menu do cliente. VSync, resolução, iluminação, API, sombras e outras opções fora do registro ficam indisponíveis. Nenhuma promessa de desempenho. |
| Linux | [Sober](https://sober.vinegarhq.org/), [instalação](https://vinegarhq.org/Sober/Installation.html), [configuração](https://vinegarhq.org/Sober/Configuration/), [Flatpak](https://docs.flatpak.org/en/latest/flatpak-command-reference.html) | Somente Flatpak do sistema em /usr/bin com org.vinegarhq.Sober. Descoberta, início e reconhecimento por nome experimentais. Sem flags, deep links ou instalação automática. Sem Roblox nativo. X11 e Wayland não testados. |
| Hardware | Windows e Linux · [sysinfo](https://docs.rs/sysinfo/0.37.2/sysinfo/), [DXGI](https://learn.microsoft.com/en-us/windows/win32/api/dxgi/ns-dxgi-dxgi_adapter_desc) | CPU/RAM e uma GPU observadas no Windows. DXGI mede limites reportados. PDH mediu carga do motor 3D e memória dedicada do processo no Windows. Sem temperatura, FPS ou suporte à GPU no Linux. |
| Entrega | [Windows](https://v2.tauri.app/distribute/windows-installer/), [updater](https://v2.tauri.app/plugin/updater/), [Cargo](https://doc.rust-lang.org/cargo/commands/cargo-build.html), [CI](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations), [React](https://react.dev/reference/react/Component) | Lockfiles, build, CI e recuperação de falhas da interface. Assinatura e atualizações bloqueadas até definir chaves e canal. |

## Registro FastFlags

Cada item usa a fonte oficial acima, Windows, data de revisão desta página, reinício do Player e estado EXPERIMENTAL. Padrão interno desconhecido. Omitir uma chave deixa a escolha com o jogo. Os limites abaixo são do editor e não uma garantia do cliente.

| Identificador | Categoria | Política |
|---|---|---|
| DFFlagTextureQualityOverrideEnabled | Texturas | Booleano. Ativa nível manual. |
| DFIntTextureQualityOverride | Texturas | Inteiro 0–3, exige ativação. |
| FIntDebugForceMSAASamples | Renderização | Inteiro 1, 2, 4 ou 8. Amostras de suavização. |
| DFIntDebugFRMQualityLevelOverride | Renderização | Somente inteiro 1. Solicita nível baixo. |
| FIntFRMMinGrassDistance | Terreno | Somente inteiro 0 em par com a distância máxima. |
| FIntFRMMaxGrassDistance | Terreno | Somente inteiro 0 em par com a distância mínima. |

A revisão 0.2 confirmou os seis identificadores na lista oficial. O log comprova a leitura do objeto, sem garantir o efeito por chave. Veja [resultados reais](BENCHMARK-0.2.md).

Os repositórios foram consultados como referências históricas. Corestrap identifica o repositório selvoxel/corestrap e corestrap.app no README. Não usamos binários, marcas gráficas ou código desses projetos.
