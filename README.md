<p align="center">
  <img
    src="https://raw.githubusercontent.com/threeebs/threeebs/main/docs/image/threeebs-readme-banner-2.png"
    alt="Threeebs"
    width="100%"
  />
</p>

# Threeebs Docs

Documentação pública da **Threeebs**, uma empresa de tecnologia que ajuda pessoas a transformar ideias em sistemas próprios, funcionais e preparados para evoluir.

A Threeebs combina desenvolvimento humano, inteligência artificial e infraestrutura para acompanhar um projeto desde a descoberta inicial até a construção, publicação e evolução contínua.

> Comece pequeno, cresça no seu ritmo e construa uma base que possa evoluir sem precisar recomeçar do zero.

---

## Navegação rápida

- [Sobre a Threeebs](#sobre-a-threeebs)
- [Empresa e identidade](#empresa-e-identidade)
- [Produto e funcionamento](#produto-e-funcionamento)
- [Jornada de um projeto](#jornada-de-um-projeto)
- [Estado da documentação](#estado-da-documentação)
- [Contato](#contato)

---

## Sobre a Threeebs

A Threeebs existe para tornar a criação de tecnologia mais acessível sem transformar facilidade em dependência.

Uma ideia pode começar como uma página, um site, um MVP ou um sistema simples. A partir desse primeiro passo, construímos uma base técnica que pode ganhar novas funcionalidades, integrações, automações e estruturas conforme o projeto amadurece.

O trabalho acontece em parceria. O cliente apresenta sua ideia, suas necessidades e seus objetivos; a Threeebs ajuda a organizar o contexto, definir prioridades, construir o sistema e encontrar caminhos possíveis de evolução.

Durante essa jornada, buscamos preservar princípios como:

- autonomia;
- segurança;
- clareza;
- privacidade;
- simplicidade;
- evolução proporcional ao contexto;
- responsabilidade compartilhada.

Conheça a visão geral em [Sobre a Threeebs](docs/empresa/sobre-mae.md) ou leia o [Manifesto](docs/empresa/manifesto.md).

---

## Empresa e identidade

Os documentos desta seção apresentam a visão, o posicionamento e os fundamentos da Threeebs.

- [Fundamentos iniciais da empresa](docs/empresa/fundamentos-iniciais.md) — propósito, missão, visão, valores e princípios.
- [Manifesto](docs/empresa/manifesto.md) — a visão humana por trás da Threeebs.
- [Sobre](docs/empresa/sobre-mae.md) — apresentação principal da empresa.
- [Sobre para a Home](docs/empresa/sobre-home.md) — versão curta para a página inicial.
- [Sobre Comercial](docs/empresa/sobre-comercial.md) — apresentação orientada à proposta de valor.
- [Sobre Institucional](docs/empresa/sobre-institucional.md) — visão institucional da empresa.
- [Sobre Técnico](docs/empresa/sobre-tecnico.md) — visão inicial da arquitetura, ambientes e infraestrutura.

---

## Produto e funcionamento

A Threeebs não trata a criação, a hospedagem e a evolução como experiências separadas. Esses elementos fazem parte de uma mesma jornada de produto.

Uma ideia pode começar pequena, tornar-se um MVP funcional, ser publicada em um ambiente próprio e continuar crescendo conforme surgem necessidades, aprendizado e oportunidades.

Para entender essa estrutura, consulte:

- [Produto e formalização inicial](docs/produto/produto-formalizacao-inicial.md) — definição geral do produto e de sua evolução.
- [Como funciona](docs/produto/como-funciona.md) — visão prática da construção de um projeto.
- [Catálogo público de produtos](docs/produto/catalogo-publico-inicial.md) — linha atual de soluções e seus usos.
- [Princípios de projeto](docs/produto/principios-de-projeto.md) — critérios que orientam decisões e desenvolvimento.
- [Diagnóstico Técnico-Estratégico](docs/produto/diagnostico-tecnico-estrategico.md) — análise e formalização de projetos.
- [Modelos de relação](docs/produto/modelos-de-relacao.md) — prestação de serviço, parceria e sociedade.
- [Ciclo de vida do projeto](docs/produto/ciclo-de-vida-do-projeto.md) — etapas desde a descoberta até o pós-projeto.

---

## Jornada de um projeto

O fluxo pode variar conforme o tamanho e a complexidade de cada ideia, mas a jornada geral segue esta direção:

```text
Ideia
  ↓
Descoberta
  ↓
Diagnóstico e alinhamento
  ↓
Definição do MVP
  ↓
Construção em pequenas etapas
  ↓
Validação no Sandbox
  ↓
Publicação
  ↓
Acompanhamento e evolução
```

A intenção não é prever tudo desde o início. Documentamos e construímos o necessário para que cada próximo passo seja tomado com clareza.

Veja a jornada completa no [Ciclo de vida do projeto](docs/produto/ciclo-de-vida-do-projeto.md).

---

## Estado da documentação

Esta é a primeira versão pública da documentação da Threeebs.

Os documentos registram a direção atual da empresa e do produto, mas continuam em evolução. Estrutura, linguagem, modelos comerciais e detalhes operacionais poderão ser refinados conforme a plataforma e os projetos amadurecem.

---

## Contato

Quer conversar sobre uma ideia, projeto ou parceria?

**E-mail:** [threeebsite@gmail.com](mailto:threeebsite@gmail.com)


---

## Portal de documentação

O repositório também contém a aplicação web do **Threeebs Docs**, publicada em `docs.3eb.site`.

### Estrutura de conteúdo

Os artigos são arquivos Markdown e são descobertos automaticamente:

```text
public/
  index.php
  assets/
    docs.css
    docs.js
  docs/
    index.md
    empresa/
    produto/
  usuarios/
    01-primeiros-passos.md
  threeebs-codes/
    01-visao-geral.md
```

- `docs/`: documentação geral, institucional e de produtos.
- `usuarios/`: guias de uso para clientes e usuários.
- `threeebs-codes/`: documentação técnica para desenvolvimento e integrações.

### Ordem e metadados

Os arquivos são ordenados naturalmente pelo caminho. Use prefixos numéricos para controlar a sequência:

```text
01-primeiros-passos.md
02-criar-conta.md
03-gerenciar-projeto.md
```

Metadados opcionais no início do Markdown:

```yaml
---
title: Título do artigo
description: Resumo exibido na navegação e na página.
order: 1
---
```

O título também pode ser obtido do primeiro cabeçalho `#` quando o metadado não estiver presente.

### Aplicação

A aplicação utiliza PHP 8.3 ou superior, sem banco de dados para armazenar artigos. Todos os arquivos da aplicação e os diretórios Markdown ficam dentro da raiz pública do próprio projeto ThreeebsCode (`public/`). O PHP usa `__DIR__` como raiz de conteúdo e lê somente `docs/`, `usuarios/` e `threeebs-codes/` desse ambiente. Isso é compatível com o runtime PHP isolado, que monta somente o projeto em `/var/www/project` e em modo somente leitura. A aplicação não tenta acessar o storage global, diretórios de outros projetos ou arquivos fora do projeto. O navegador consome os endpoints JSON e renderiza Markdown com sanitização de HTML.

Endpoints internos:

- `?api=nav`: categorias e índice dos artigos.
- `?api=doc&slug=docs/empresa/sobre-mae`: conteúdo de um artigo.
- `?api=search&q=termo`: pesquisa global.

A pesquisa percorre as três categorias públicas. Não publique segredos, tokens, credenciais ou informações internas nos arquivos Markdown.
