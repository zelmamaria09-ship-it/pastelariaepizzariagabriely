# Criar a função RPC `delete_order` no Lovable

Este arquivo contém a solicitação para aplicar a correção no banco pelo editor do Lovable.

> **Importante:** não execute SQL manualmente pelo GitHub. O projeto determina que alterações no banco sejam criadas e aplicadas pelo Lovable, respeitando o mecanismo de autenticação já existente.

## Comando para o Lovable

Analise o banco de dados e implemente a função RPC `public.delete_order(p_token text, p_order_id uuid)` para permitir que o botão X do painel administrativo exclua um pedido.

Antes de implementar:

1. Inspecione as definições reais de `public.update_order_status`, `public.list_today_orders`, `public.orders` e das funções auxiliares de validação de token.
2. Reutilize exatamente a mesma validação de token administrativo já adotada pelas funções protegidas existentes. Não invente outro formato de token, segredo ou mecanismo de autenticação.
3. Confirme os nomes e tipos reais das colunas da tabela `public.orders`.

Requisitos obrigatórios:

- A função recebe `p_token text` e `p_order_id uuid`.
- Rejeita token ausente ou inválido, seguindo o padrão de segurança das RPCs existentes.
- Exclui somente a linha de `public.orders` cujo `id` seja igual a `p_order_id`.
- Não aceita identificador de pedido fornecido pelo cliente sem validar o token.
- Retorna `true` somente quando exatamente um pedido for excluído; retorna `false` quando nenhum pedido corresponder ao ID.
- Configure `SECURITY DEFINER` somente se for necessário e com `search_path` fixo e seguro; não conceda acesso público irrestrito.
- Revogue permissões de execução de papéis não autorizados e conceda apenas o necessário para o papel usado pelo frontend, mantendo a validação interna do token.
- Não altere nem apague outros pedidos, produtos, configurações, histórico ou dados da loja.
- Não modifique a numeração diária nem as funções de criação e listagem de pedidos.

Aplicação e teste:

1. Crie a alteração do banco pelo fluxo de migrations do próprio Lovable e aplique-a ao banco conectado ao projeto.
2. Verifique que a RPC aparece e pode ser chamada pelo frontend com os parâmetros exatos `p_token` e `p_order_id`.
3. Faça um teste controlado com um pedido de teste: exclua pelo botão X, confirme que a resposta é `true` e que o pedido não retorna após atualizar o painel.
4. Teste também token inválido e ID inexistente; nenhum outro pedido pode ser afetado.
5. Informe o resultado da aplicação e dos testes, incluindo qualquer erro real encontrado.

Não considere a tarefa concluída apenas por criar um arquivo SQL ou uma migration no repositório: a função precisa estar aplicada no banco conectado ao Lovable.
