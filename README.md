# Controle de Manutenção de Equipamentos e Laboratórios — API Própria com Banco de Dados

Sistema Web em três camadas (Front-end em HTML/CSS/JavaScript puro, Back-end em Node.js + Express e Banco de Dados relacional SQLite) desenvolvido para a disciplina de **Programação Web (Sistemas de Informação)**.

## Integrantes

- **Lucas Patrik Lopes dos Santos** — Matrícula: `2021015036` (Sistemas de Informação / IEG)
- **Luiz Otavio Caripuna da Cunha** — Matrícula: `2022004270` (Sistemas de Informação / IEG)
- **Marcos Vinicius Sampaio de Sousa** — Matrícula: `2022004289` (Sistemas de Informação / IEG)

## Tema

**Controle de Manutenção de Equipamentos / Laboratórios** — Gerenciamento técnico de equipamentos patrimoniados alocados em laboratórios acadêmicos, acompanhando fabricante, estado operacional (`Operacional`, `Em Manutenção`, `Com Defeito`), data da próxima revisão, custo acumulado de manutenção e relatório consolidado por laboratório.

---

## Escolha do Banco de Dados e Justificativa

**Banco escolhido:** SQLite (acessado via driver nativo `sqlite3` no Node.js).

- **Por que serve ao problema:** O controle de manutenção de equipamentos exige dados estruturados, integridade referencial entre equipamentos e laboratórios (`FOREIGN KEY`), restrição de unicidade para números de patrimônio (`UNIQUE`), validação de valores permitidos (`CHECK` para status e custo não negativo) e consultas relacionais com `JOIN` e agregações (`COUNT`, `SUM`, `GROUP BY`). Como o SQLite opera em arquivo local único (`database/manutencao.db`), elimina a necessidade de instalar um servidor de banco externo, garantindo execução imediata e reproduzível na máquina do professor.
- **Como os dados foram modelados:**
  - `laboratorios` (`id`, `nome`, `bloco`, `responsavel`, `criado_em`): armazena os laboratórios e seus respectivos responsáveis técnicos.
  - `equipamentos` (`id`, `nome`, `patrimonio`, `laboratorio_id`, `fabricante`, `status`, `proxima_revisao`, `custo_manutencao`, `observacoes`, `atualizado_em`): tabela principal com 10 campos e chave estrangeira `laboratorio_id` referenciando `laboratorios(id)` com `ON DELETE RESTRICT`.
- **Limitações percebidas:** O SQLite realiza travamento em nível de arquivo durante operações de escrita simultâneas, o que reduz a escalabilidade sob alta concorrência de gravações paralelas, além de não possuir controle nativo de usuários em rede. Para uso multiusuário distribuído em produção, seria indicada a migração para PostgreSQL ou MySQL.

---

## Passo a Passo para Executar o Projeto

### Pré-requisitos

- **Node.js** (versão 20.17 ou superior — LTS recomendada) e **npm** instalados na máquina.

### Execução rápida

Na raiz do projeto, execute os comandos abaixo em sequência (compatível com qualquer terminal no Windows, Linux ou macOS):

```text
npm install
npm run db:init
npm start
```

Se preferir em linha única:
- **Linux, macOS, Git Bash, CMD ou PowerShell 7+:**
  ```bash
  npm install && npm run db:init && npm start
  ```
- **Windows PowerShell 5.1 (padrão do Windows 10/11):**
  ```powershell
  npm install; if ($?) { npm run db:init }; if ($?) { npm start }
  ```

Depois, abra `http://localhost:3000` no navegador.

### Passo a passo detalhado

#### 1. Instalar as dependências

Na raiz do projeto, execute:

```bash
npm install
```

#### 2. Criar e popular o banco de dados

Execute o script de inicialização (que aplica `database/schema.sql` e `database/seed.sql`, criando 5 laboratórios e 12 equipamentos iniciais em `database/manutencao.db`):

```bash
npm run db:init
```

#### 3. Iniciar o servidor local

```bash
npm start
```

O servidor será iniciado em `http://localhost:3000`.

#### 4. Abrir a página web

Com o servidor em execução, acesse no navegador:

```text
http://localhost:3000
```

---

## Lista de Rotas da API

Todas as rotas respondem em **JSON** com CORS habilitado.

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Verifica se o servidor está ativo. |
| `GET` | `/api/equipamentos` | Lista equipamentos com suporte a busca (`?nome=`), filtro por laboratório (`?laboratorio_id=`), filtro de pendências (`?pendente_manutencao=true`), ordenação (`?sort=nome&order=asc`) e paginação (`?page=1&limit=8`). |
| `GET` | `/api/equipamentos/:id` | Retorna a ficha técnica completa de um equipamento específico. |
| `POST` | `/api/equipamentos` | Cadastra um novo equipamento (valida campos obrigatórios e retorna `400`/`409` em caso de erro). |
| `PUT` | `/api/equipamentos/:id` | Atualiza os dados de um equipamento existente. |
| `DELETE` | `/api/equipamentos/:id` | Exclui um equipamento pelo ID. |
| `GET` | `/api/laboratorios` | Lista todos os laboratórios cadastrados. |
| `POST` | `/api/laboratorios` | Cadastra um novo laboratório. |
| `GET` | `/api/relatorios/laboratorios` | Retorna resumo geral e agregação por laboratório (`GROUP BY` no SQLite: total de equipamentos, operacionais, em manutenção, com defeito e custo total). |

---

## Bibliotecas e Declaração de Uso de IA

- **Bibliotecas utilizadas:**
  - [`express`](https://expressjs.com/) — servidor HTTP e roteamento da API REST.
  - [`cors`](https://www.npmjs.com/package/cors) — liberação de CORS para requisições entre origens/portas diferentes.
  - [`sqlite3`](https://www.npmjs.com/package/sqlite3) — driver nativo SQLite para Node.js.
- **Declaração de uso de IA:** Ferramentas de inteligência artificial foram utilizadas de forma pontual como suporte na escrita e revisão de código, consultas sobre sintaxe SQLite/Express e formatação da documentação. Toda a arquitetura, regras de negócio e testes locais foram conduzidos pela equipe.
