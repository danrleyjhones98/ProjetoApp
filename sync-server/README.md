# Servidor local e banco de dados do ProjetoApp

Este servidor gratuito roda no seu computador, guarda os dados do aplicativo em
`sync-server/projetoapp.sqlite3` (SQLite) e sincroniza o PC e o celular quando
ambos acessam o mesmo servidor pela rede Wi-Fi. Ele usa somente a biblioteca
padrão do Python; não precisa instalar pacotes.

## Iniciar no Windows

1. Instale o Python 3 caso o comando `py -3 --version` ainda não funcione.
2. Na pasta do projeto, clique duas vezes em `Iniciar-Servidor.bat`, ou abra o
   PowerShell nessa pasta e execute:

   ```powershell
   py -3 .\sync-server\server.py
   ```

3. Na primeira execução, o servidor cria uma chave de acesso e a mostra no
   terminal. Guarde-a; informe essa mesma chave na configuração de sincronização
   do PC e do celular. O arquivo `sync-server/config.json` guarda essa chave
   para as próximas inicializações. Não o envie nem o publique.
4. Se o Firewall do Windows perguntar, permita o Python somente em redes
   privadas. Não habilite o acesso em redes públicas.
5. No PC, abra `http://localhost:8080`. Para abrir no celular, conecte-o à mesma
   rede Wi-Fi, execute `ipconfig` no PC, localize o **Endereço IPv4** do
   adaptador Wi-Fi e abra `http://ENDERECO-IP-DO-PC:8080` no Safari ou Chrome.
   Por exemplo: `http://192.168.1.25:8080`. Use esse endereço do PC também no
   próprio computador para que ambos usem a mesma origem.
6. Em **Cadastros → Sincronização com o servidor**, informe esse endereço e a
   chave uma vez em cada aparelho. Ao salvar a configuração, o app inicia a
   sincronização: se o aparelho estiver vazio, ele baixa os dados existentes;
   se ainda não houver dados no servidor, envia os dados locais. Depois disso,
   alterações são enviadas e verificadas automaticamente a cada 5 segundos
   enquanto o app estiver aberto, conectado e na mesma rede Wi-Fi. Ao voltar ao
   app, ele verifica novamente; não é necessário clicar nos botões de enviar ou
   baixar durante o uso normal.

## Iniciar automaticamente ao entrar no Windows

Neste computador, a tarefa agendada **ProjetoApp Local Server** inicia o
servidor quando o usuário Lucas entra no Windows. Ela roda sem abrir uma janela
de terminal; não é necessário clicar em `Iniciar-Servidor.bat` após cada login.
O PC precisa estar ligado e conectado à rede para que o celular sincronize.

Para conferir a tarefa, abra **Agendador de Tarefas → Biblioteca do Agendador de
Tarefas → ProjetoApp Local Server**. Se a pasta do projeto ou a instalação do
Python for movida, atualize o caminho da ação da tarefa. Para removê-la, execute
no PowerShell:

```powershell
Unregister-ScheduledTask -TaskName "ProjetoApp Local Server" -Confirm:$false
```

## Link público temporário do Cloudflare

O `cloudflared` está instalado neste computador. A tarefa agendada
**ProjetoApp Cloudflare Tunnel** inicia um Quick Tunnel quando você entra no
Windows e aguarda o servidor local ficar disponível. O endereço HTTPS gerado
aparece em **Cadastros → Link temporário do Cloudflare**; abra esse link no
celular e configure nele a chave do servidor. A aplicação usa o link atual como
endereço de sincronização e acompanha automaticamente um novo endereço quando
o túnel for recriado.

Esse link é público: qualquer pessoa que o receber pode abrir a interface do
app. A chave continua exigida para ler ou gravar os dados sincronizados; não a
compartilhe. O conteúdo enviado pelo túnel passa pela rede da Cloudflare. O
Quick Tunnel é temporário e voltado a testes, sem garantia de disponibilidade;
o endereço muda quando o túnel reinicia. Após reiniciar o computador, consulte
o link novo pela página local do PC em `http://localhost:8080` ou pelo endereço
Wi-Fi do computador.

Para remover a tarefa do túnel, execute no PowerShell:

```powershell
Unregister-ScheduledTask -TaskName "ProjetoApp Cloudflare Tunnel" -Confirm:$false
```

Se o endereço não abrir, confirme que os dois aparelhos estão na mesma rede,
que o servidor continua aberto no PC e que o Firewall permite conexões em rede
privada. O endereço IPv4 pode mudar quando o roteador reinicia; atualize o
endereço salvo nos aparelhos se isso acontecer.

## Limites e segurança

- O computador precisa estar ligado, com o servidor em execução e conectado à
  mesma rede Wi-Fi para sincronizar. Fora dessa rede, os dados continuam no
  aparelho e sincronizam quando ele voltar a acessar o servidor.
- O acesso pela rede local usa HTTP; use somente em uma rede Wi-Fi privada e
  confiável. Para acesso externo, o Quick Tunnel usa HTTPS, mas o link é
  público, temporário e sem garantia de disponibilidade.
- O app mantém uma cópia local no navegador. A primeira sincronização exige
  escolher qual cópia manter se já houver dados diferentes no aparelho e no
  servidor. Sincronizações com alterações feitas ao mesmo tempo param e pedem
  uma escolha, sem mesclar os registros.
- O app continua tentando sincronizar quando a aba fica em segundo plano, mas o
  navegador pode atrasar essas verificações. Com o app fechado, as alterações
  ficam guardadas no aparelho e sincronizam quando ele voltar a ficar aberto e
  conectado.
- O servidor serve somente os arquivos públicos do app. O arquivo da chave e o
  banco SQLite não são disponibilizados por HTTP.
- Faça backups periódicos da pasta `sync-server`, especialmente do arquivo
  `projetoapp.sqlite3`. O arquivo `config.json` contém a chave e deve ficar
  privado.

## Testes

Na pasta do projeto, execute:

```powershell
py -3 -m unittest discover -s .\sync-server -p "test_*.py"
```
