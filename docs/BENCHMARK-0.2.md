# Verificação local de Extreme · Windows · 30/12/2026 UTC

Na máquina com Ryzen 5 5600GT, Radeon integrada e 7,4 GiB de RAM utilizável, o protocolo roblox apontava para o RobloxPlayerBeta.exe oficial da versão version-dad5a61e875c45b3, cliente 0.751.0.7511608. A assinatura Authenticode foi verificada com resultado Valid e editor Roblox Corporation. A pasta paralela do Bloxstrap ficou intacta.

## Como foi medido

Abrimos a experiência pública [Empty Baseplate](https://www.roblox.com/games/6888797/Empty-Baseplate) por ID no protocolo oficial. Capturas da janela mostraram a cena inicial em 1440 × 900, com a câmera parada. A medição inicial usou o Player retomado da bandeja. O teste do Extreme usou um processo novo. Mantivemos o limite de 240 FPS e a preferência de qualidade já salva em 1. O limite não representa a taxa medida.

Cada coleta de aproximadamente 26 s teve 12 leituras via contadores de desempenho do Windows. A CPU é a variação do tempo de processamento dividida pelo intervalo e pelos 12 processadores lógicos. A RAM é o working set. A GPU é o motor 3D mais ocupado associado ao PID. Memória dedicada e compartilhada são as leituras GPU Process Memory do Windows. Os números de memória de um processo não devem ser somados para obter o total da máquina.

| Média | Original | Extreme | Extreme, repetição |
|---|---:|---:|---:|
| CPU do processo | 4,35% | 3,98% | 3,85% |
| RAM do processo | 1.429,5 MiB | 1.452,4 MiB | 1.462,2 MiB |
| GPU 3D | 55,50% | 56,67% | 55,92% |
| Memória gráfica dedicada | 319,8 MiB | 212,9 MiB | 212,9 MiB |
| Memória gráfica compartilhada | 292,2 MiB | 287,3 MiB | 287,3 MiB |

O arquivo original era ausente. O Nexstrap salvou essa condição na cópia por versão e gravou seis valores. O registro LoadClientSettingsFromLocal do novo Player exibiu os seis valores exatos. O chão e as roupas apareceram com menos detalhes. A diferença observada de 106,9 MiB de memória dedicada corresponde a aproximadamente 33,4%. É uma observação de uma cena e não uma projeção para outros jogos. As duas coletas com o perfil foram da mesma sessão. A comparação pode sofrer influência de cache, servidor e tempo desde a abertura. CPU e carga da GPU não permitem deduzir FPS. Os atalhos de estatística não produziram um contador visível. Sem FPS, tempo de quadro ou 1% low verificados.

## Repetição

1. Escolha um único Player Win32 compatível. Saia também pela bandeja antes de iniciar cada condição. Verifique a revisão do arquivo e o registro de leitura. Não use backups de outra versão.
2. Compare a mesma experiência, a mesma resolução e a mesma câmera. Aguarde o aquecimento e alterne A/B e B/A em várias sessões independentes. Para FPS use o [contador nativo](https://create.roblox.com/docs/performance-optimization/identify). Registre o modo de foco e a versão.
3. Diagnóstico permite restaurar o estado anterior com o jogo fechado. Se o arquivo não existia, a restauração o remove após salvar o estado atual. Perfis selecionados e configurações em disco são independentes.

Não foram aplicadas alterações de drivers, plano de energia, registro, serviços, autenticação ou executáveis.
