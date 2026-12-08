# Tráfego Local: o método Desbrave

Página de vendas + conteúdo do curso **"Tráfego Local: o método Desbrave"**, da Desbrave Marketing (Thiago, Nova Iguaçu/RJ).

- **Promessa:** em 30 dias, montar e rodar a primeira campanha de um negócio local no Instagram e no Facebook, e aprender a ler os números sem queimar dinheiro.
- **Público:** donos de hamburgueria, lanchonete, depósito de bebida, barbearia, clínica, academia e pequenos comércios; e social medias iniciantes.
- **Preço:** de R$ 497 por **R$ 197** à vista ou 12x de R$ 19,90. Líquido por venda na Kiwify: R$ 176,80 (taxa 8,99% + R$ 2,49).
- **Plataforma de venda:** Kiwify (checkout + área de membros). **Nada aqui promete renda ou resultado garantido.**

## Arquivos

| Arquivo | O quê |
|---|---|
| `index.html` | Página de vendas completa (mobile-first, sem dependências pesadas) |
| `comprar/index.html` | Redirect de marca própria para o checkout da Kiwify (`/comprar`) |
| `curso/modulo-01-o-jogo-do-trafego-local.md` … `curso/modulo-07-vender-o-servico.md` | Conteúdo completo do curso: objetivo, aulas e roteiro de gravação por módulo |
| `README.md` | Este arquivo |

## Antes de publicar — 3 trocas obrigatórias

1. **Link do checkout da Kiwify:** procure por `SEU-LINK-AQUI` em `index.html` e em `comprar/index.html` e troque pelo link real do checkout (aba Links do produto na Kiwify). Mantenha os parâmetros UTM.
2. **Meta Pixel:** em `index.html` o bloco do Pixel está comentado. Descomente e troque `SEU-PIXEL-ID` pelo Pixel ID real da BM_Bravari_Burguer. **Nunca invente um Pixel ID.**
3. **Prova social:** a seção de depoimentos da página está marcada como placeholder. Só publique depoimentos/prints reais **com autorização** do cliente.

## Como publicar

> **GitHub Pages não pode ser usado como hospedagem comercial** (termos do GitHub proíbem usar o Pages para tocar um negócio/loja online). O repositório fica aqui no GitHub para versionamento, e o site é publicado em **Vercel ou Netlify (planos gratuitos)**.

### Vercel (recomendado)
1. Em [vercel.com](https://vercel.com), clique em **Add New → Project** e importe este repositório (`Thiagodyaz/Trafegolocal`).
2. Framework: **Other**. Build: nenhum. Output: raiz do repositório.
3. Deploy. O site fica em `trafegolocal.vercel.app` (ou no domínio próprio configurado).
4. Cada push na branch `main` faz deploy automático.

### Netlify (alternativa)
1. Em [netlify.com](https://www.netlify.com), **Add new site → Import an existing project** → GitHub → este repositório.
2. Build command: vazio. Publish directory: `.` (raiz).
3. Deploy. O site fica em `trafegolocal.netlify.app` (ou no domínio próprio configurado).

### Domínio próprio (opcional, recomendado)
Registrar (ex.: Registro.br, ~R$ 40–60/ano) e apontar o DNS para a Vercel/Netlify, ativando HTTPS. Ex.: `trafegolocal.desbrave.marketing`. O link curto de marca fica `seusite.com.br/comprar`.

## Fluxo completo do projeto

1. **Kiwify:** criar o produto "Tráfego Local: o método Desbrave" (pagamento único, área de membros da Kiwify), 7 módulos, preço R$ 197, checkout com Pix/cartão/boleto, Pixel configurado.
2. **Página:** trocar o link do checkout e o Pixel ID aqui, publicar na Vercel/Netlify.
3. **Pixel:** criar/verificar Pixel e domínio na BM_Bravari_Burguer; testar eventos (PageView, ViewContent, InitiateCheckout, Purchase) no Gerenciador de Eventos.
4. **Tráfego pago:** campanha pausada na BM_Bravari_Burguer (ad_account_id 651669391304465), objetivo Vendas, Facebook + Instagram, teste ABO R$ 60/dia × 7 dias = R$ 420. Ativação só com o dinheiro adicionado pelo Thiago.

## Regras deste repositório

- Nunca inventar depoimentos, resultados, números de alunos ou Pixel ID.
- Todo placeholder está marcado com `SEU-LINK-AQUI` / `SEU-PIXEL-ID` / "PENDENTE".
- Sem cloaker: o botão de compra mostra que vai para o checkout seguro da Kiwify, e o destino é o mesmo para revisor e visitante.
