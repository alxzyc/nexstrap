# Próximas validações

1. Repetir os testes reais após troca de versão e validar instalação e recuperação em VM Windows limpa. Identificar o executável ativo antes de habilitar edição em instalações ambíguas.
2. Confirmar efeitos individualmente em cenário repetível. Instrumentar rollback após falha de releitura e conflitos entre instâncias. Testar leitor de tela, DPI alto e múltiplos monitores.
3. Executar CI Linux, testar X11/Wayland, Flatpak de usuário/sistema, Sober e ausência do pacote. Verificar nome do processo em sessão real.
4. Medir processo inteiro com WebView2, memória e consumo durante jogo. Avaliar bandeja e autostart desativado por padrão.
5. Aprovar licença, assinar artefatos e validar atualização autenticada e reversível antes de distribuição. Nenhuma publicação automática.
