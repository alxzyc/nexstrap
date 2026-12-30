# Decisões

- **Handler existente no Windows.** Entregar URIs reconstruídas ao sistema preserva autenticação e atualizações do Player. Executar binários locais ou substituir protocolos aumentaria a confiança necessária. O pedido aceito pelo sistema pode não iniciar o cliente.
- **Arquivos JSON limitados.** Perfis portáteis e apenas 50 sessões dispensam migrações SQLite. A persistência regrava arquivos pequenos e não oferece consultas históricas complexas.
- **Edição restrita.** A lista oficial muda. Presets editáveis por duplicação e um subconjunto validado no Rust reduzem a superfície de erro de um editor irrestrito. Sem medição, não declarar ganho.
- **Atualização manual.** Sem chave pública ou endpoint aprovados, o produto não baixa pacotes executáveis. Habilitar atualização exigirá assinatura verificável e teste de rejeição.
- **Build local GNU.** MSVC estava incompleto. Rust GNU e GCC portáteis foram separados em .local, sem alteração do toolchain global. A CI de distribuição deve preferir MSVC.
