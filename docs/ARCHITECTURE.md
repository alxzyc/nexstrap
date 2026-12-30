# Arquitetura

A janela principal usa React, Zustand e páginas carregadas sob demanda. A UI chama comandos de domínio, sem acesso geral a processos ou arquivos. O runtime Tauri executa comandos assíncronos e serializa o estado nativo com Mutex. O caminho local e Downloads vêm do Tauri.

GameAdapter fornece descoberta, capacidades, ação de instalação, lançamento, reconhecimento do processo e aplicação. RobloxAdapter separa os mecanismos de Windows e Linux em tempo de compilação. Um segundo jogo exigirá um seletor de adaptador e outro registro de opções. A versão atual tem um único adaptador ativo.

Config aceita até 50 perfis pessoais. A política nativa valida tipos e pares de chaves. Uma alteração compara a revisão SHA-256 com o arquivo relido, salva os bytes originais e metadados, verifica a cópia, persiste um temporário no diretório de destino e relê. Rollback automático condicionado à revisão evita sobrescrever uma edição concorrente. Arquivo ausente é um estado restaurável. Reparação separada isola JSON inválido. A pasta de backups comporta 40 snapshots até remoção explícita.

Monitor usa sysinfo, DXGI no Windows e medições locais. CPU do processo é dividida pelo número de threads lógicas. Uma sessão começa na primeira observação, termina na última amostra antes da saída ou fechamento. Até 50 resumos em JSON e 40 pontos de CPU em memória. A interface solicita amostras em 20 s em repouso, 5 s em jogo ou nas telas de monitoramento e 2 s durante abertura. O WebView pode atrasar timers minimizados. O primeiro valor de CPU não aparece até existir intervalo válido.

A classificação usa RAM utilizável, threads e maior VRAM dedicada reportada. Até 2 threads ou menos de 5 GiB sugere Potato. Abaixo de 9 GiB com menos de 2 GiB dedicados sugere Performance, como no cenário 5600GT/8 GB. A categoria superior exige 28 GiB, 12 threads e 8 GiB dedicados. VRAM pequena é indício de memória compartilhada, não identifica de modo conclusivo a GPU em uso. A classificação é heurística e não prevê FPS.

## Verificação no Windows 0.2

A resolução do handler identifica o executável antes de permitir alterações. O monitor verifica janelas visíveis do PID, incluindo as minimizadas, para distinguir o auxiliar de bandeja. PDH mede a utilização máxima entre motores 3D do mesmo PID e soma memória dedicada dos adaptadores. O histórico guarda amostras agregadas, o hash do arquivo e se a leitura foi observada. Quando habilitado, o monitor procura a mesma configuração em até 64 KiB iniciais de logs do Player criados até dez segundos do início do processo. A confirmação não é prova de ganho nem atestação criptográfica. Linhas, nomes e conteúdo de logs não são persistidos. Um processo reaproveitado pode manter o estado anterior até sair pela bandeja.
