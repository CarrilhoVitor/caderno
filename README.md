# Caderno — Bloco de notas

Um bloco de notas pessoal, rápido e prático, feito para usar no celular (principalmente no iPhone) sem precisar de conta, login ou internet. Você abre, escreve e fecha: a nota já está salva.

## O que ele faz

- **Criar e editar notas** com salvamento automático a cada tecla digitada
- **Busca instantânea** por título e conteúdo, sem precisar digitar acento ("anotacao" encontra "anotação")
- **Notas fixadas** no topo da lista, separadas das recentes
- **Lixeira** com restaurar, excluir para sempre e esvaziar — além de um botão **Desfazer** logo após excluir
- **Duplicar, compartilhar e copiar** o texto de uma nota
- **Exportar** uma nota como arquivo `.txt`
- **Backup completo** em `.json`, com importação para restaurar ou migrar de aparelho
- **Lembrete de backup** quando faz tempo que você não exporta suas notas
- **Contador** de palavras e caracteres, com data de criação e de última edição
- **Etiquetas** para organizar e filtrar as notas, e **ordenação** da lista (recentes, antigas, título ou criação)
- **Checklist** dentro da nota, com progresso no card
- **Histórico de versões** (últimas 10) para recuperar um texto apagado sem querer
- **Ações por swipe** nos cards: deslizar para a direita fixa, para a esquerda manda para a lixeira
- **Cópia automática local** das notas, restaurável pela lista se algo der errado
- **Tema claro e escuro**, seguindo o sistema ou a sua escolha
- **Funciona offline** depois da primeira visita, como um app instalável (PWA)

## O que ele resolve

A maioria dos apps de notas pede conta, sincroniza com a nuvem, mostra anúncios ou demora para abrir. O Caderno resolve o caso simples: **anotar algo rápido no celular e confiar que ficou salvo**.

- Sem cadastro, sem senha, sem servidor: suas notas ficam no seu próprio navegador
- Abre direto na lista de notas, com o botão "Nova nota" sempre ao alcance do polegar
- Visual limpo de papel (fundo creme, títulos em Georgia), pensado para leitura e escrita sem distração
- Nota vazia não polui a lista: se você voltar sem escrever nada, ela some sozinha

> **Importante:** como as notas ficam salvas apenas no navegador do aparelho, limpar os dados do navegador ou trocar de celular sem exportar o backup apaga tudo. Use o botão **Backup (.json)** de tempos em tempos — o próprio app te lembra.

## Como usar

### No celular (recomendado)

1. Abra o site do Caderno no navegador do celular
2. Toque em **Nova nota** e escreva — o salvamento é automático
3. Para instalar como app no iPhone: no Safari, toque em **Compartilhar → Adicionar à Tela de Início**. Ele passa a abrir em tela cheia, como um app comum, e funciona offline

### No dia a dia

- **Buscar:** digite no campo "Buscar nas notas…" no topo da lista
- **Fixar:** abra a nota e toque no ícone de alfinete
- **Excluir:** abra a nota e toque na lixeira; se foi engano, toque em **Desfazer** ou restaure depois pela lixeira na lista
- **Compartilhar/copiar/exportar:** use os botões abaixo da barra da nota aberta
- **Backup:** na lista, toque em **Backup (.json)** para baixar todas as notas; para restaurar, use **Importar backup** e escolha o arquivo

## Como rodar localmente

O Caderno é um site estático, sem build e sem dependências: só HTML, CSS e JavaScript puro. Você só precisa de um servidor de arquivos local (abrir o `index.html` direto pelo `file://` funciona para testar o básico, mas o modo offline/PWA exige `http://localhost` ou HTTPS).

### Pré-requisitos

- [Git](https://git-scm.com/) para clonar o repositório
- Python 3 (ou qualquer servidor estático, como a extensão Live Server do VS Code)

### Passo a passo

```bash
# 1. Clone o repositório
git clone https://github.com/CarrilhoVitor/caderno.git
cd caderno

# 2. Suba um servidor local
python3 -m http.server 8000
```

Depois abra <http://localhost:8000> no navegador.

No Windows, se o comando `python3` não funcionar, tente `python -m http.server 8000` ou `py -m http.server 8000`.

Para testar no celular na mesma rede Wi-Fi, rode o servidor aceitando conexões da rede e acesse pelo IP do seu computador:

```bash
python3 -m http.server 8000 --bind 0.0.0.0
# No celular, abra http://SEU-IP-LOCAL:8000
```

## Estrutura do projeto

| Arquivo | O que é |
| --- | --- |
| `index.html` | Estrutura da página (lista, editor, lixeira e diálogos) |
| `styles.css` | Visual do app, incluindo tema claro/escuro e layout mobile |
| `app.js` | Toda a lógica: notas, busca, lixeira, backup, tema e PWA |
| `helpers.js` | Funções puras compartilhadas (busca sem acento, slug, validação de backup, migração) |
| `tests.mjs` | Testes automatizados das funções puras |
| `icon.svg` | Ícone vetorial do app (PWA) |
| `sw.js` | Service worker que guarda os arquivos para uso offline |
| `manifest.json` | Configuração de instalação como app (PWA) |
| `logo.png` | Ícone do app |

## Onde ficam os dados

As notas são salvas no `localStorage` do navegador, na chave `caderno.notes.v1`. A cada salvamento, uma **cópia automática** é gravada também na chave `caderno.notes.autobackup` (com a data da cópia); se algo der errado, o botão **Restaurar cópia automática** na lista volta as notas para essa cópia, com confirmação antes. Nada é enviado para servidor nenhum e nenhuma conta é necessária. Por isso:

- Cada navegador/aparelho tem suas próprias notas
- O backup em `.json` é a forma de migrar ou se proteger contra perda
- Se o dado salvo corromper, o app preserva uma cópia de resgate antes de gravar por cima

## Testes

As funções principais têm testes automatizados, sem instalar nada além do Node:

```bash
node tests.mjs
```

## Tecnologias

- HTML, CSS e JavaScript puro (sem framework e sem etapa de build)
- `localStorage` para persistência
- Service Worker + Web App Manifest para instalação e uso offline (PWA)
- Publicado com deploy automático a partir da branch `main`

## Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.
