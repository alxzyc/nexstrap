# Modelo de ameaças

| Risco | Controle e limite residual |
|---|---|
| Perfil malicioso | Importação até 64 KiB na interface. IPC de preferências tipado com limites de contagem, tamanho, nomes e valores. Chaves desconhecidas são recusadas na aplicação. Parsers JSON podem normalizar chaves duplicadas. |
| URI hostil | Apenas ID decimal positivo reconstruído a partir de entradas delimitadas. Sem shell, cookies ou registro de protocolo. Confia no handler Windows existente. Diretório, nome e MZ não provam autoria. O executável descoberto não é iniciado diretamente. |
| Arquivos e concorrência | Caminhos nativos fixos, bloqueio de reparse points e symlinks, leituras de até 256 KiB, identificador hexadecimal de cópia e verificação de revisão. Há uma janela de corrida entre validação e rename. Um atacante local com acesso de escrita poderia substituir também os metadados. Hash detecta corrupção, não autentica o autor. |
| Falha de gravação | Temporário no mesmo volume e backup antes da troca. Restauração vinculada à versão. Em erro de rollback, feche o Player, preserve a pasta backups e confira manualmente o estado. Não há garantia de durabilidade contra perda abrupta de energia. |
| Dependências | Lockfiles, npm audit, RustSec na CI. Revisar procedência, licenças e fixar ações por SHA antes de publicar. |
| Pacotes adulterados | Sem atualização automática, nenhum endpoint ou chave privada. Para ativar no futuro, provisionar assinatura em cofre, somente chave pública no aplicativo, rejeitar pacote adulterado, versão anterior e assinatura ausente. Validar Authenticode e assinatura do atualizador separadamente. |
| Dados sensíveis | CSP local e capacidade da janela principal sem permissões de shell ou filesystem. Log apenas com código de falha. Exportação de diagnóstico por ação explícita, sem parâmetros de lançamento ou caminhos. Backups contêm o JSON original e são privados. |

Sem privilégios administrativos para uso normal. Além da leitura de metadados, com monitoramento ativo o adaptador compara localmente o conteúdo de configuração no início do log recente associado ao Player. Não copia o log para o diagnóstico. A escrita se limita à alteração confirmada do ClientAppSettings.json no diretório detectado. Uma configuração antes ausente pode ser removida por restauração. Remoção de backup requer confirmação.
