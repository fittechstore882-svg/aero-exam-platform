# AeroExam — Plataforma de Simulação de Exames Aeronáuticos

Plataforma web de simulação de exames teóricos aeronáuticos para candidatos a
licenças (PPL, CPL, ATPL, IR) e qualificações tipo (Type Rating).

O acesso de cada utilizador é a **intersecção de três factores**: o que pagou
(disciplinas/módulos) × por quanto tempo pagou (validade) × o perfil aeronáutico
(especialidade e licença).

## Stack

| Camada | Tecnologia |
|--------|------------|
| Frontend + Backend | Next.js 16 (App Router) + React 19 |
| Estilos | Tailwind CSS v4 |
| Base de dados | PostgreSQL |
| ORM | Prisma 7 (gerador `prisma-client` + adaptador `@prisma/adapter-pg`) |
| Autenticação | JWT em cookie httpOnly (`jose` + `bcryptjs`) |
| Validação | Zod |

## Hierarquia de conteúdo

```
Especialidade → Licença/Qualificação → Módulo → Disciplina → Questão
```

## Pré-requisitos

- Node.js 22+
- PostgreSQL (local ou Docker)

## Configuração local

```bash
# 1. Instalar dependências (gera o Prisma Client via postinstall)
npm install

# 2. Iniciar PostgreSQL (exemplo com Docker)
docker run -d --name aero-pg \
  -e POSTGRES_USER=aero -e POSTGRES_PASSWORD=aero -e POSTGRES_DB=aero \
  -p 5432:5432 postgres:16

# 3. Variáveis de ambiente
cp .env.example .env   # ajuste DATABASE_URL e AUTH_SECRET

# 4. Aplicar migrações e popular dados de exemplo
npm run db:deploy
npm run db:seed

# 5. Arrancar em desenvolvimento
npm run dev
```

A app fica disponível em http://localhost:3000.

### Contas de demonstração (via seed)

| Papel | Email | Palavra-passe |
|-------|-------|---------------|
| Administrador | `admin@aeroexam.ao` | `admin123` |
| Candidato | `candidato@aeroexam.ao` | `candidato123` |

## Scripts

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | `prisma generate` + build de produção |
| `npm run start` | Servidor de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | Verificação de tipos (`tsc --noEmit`) |
| `npm run db:migrate` | Criar/aplicar migrações (dev) |
| `npm run db:deploy` | Aplicar migrações (produção) |
| `npm run db:seed` | Popular dados de exemplo |
| `npm run db:reset` | Repor a base de dados |

## Variáveis de ambiente

| Variável | Descrição |
|----------|-----------|
| `DATABASE_URL` | String de ligação PostgreSQL |
| `AUTH_SECRET` | Segredo para assinar os tokens de sessão (`openssl rand -hex 32`) |

## Estado do desenvolvimento

Este repositório implementa a **Fase 1 (fundação)** descrita no documento técnico:

- [x] Autenticação e gestão de utilizadores (papéis Candidato/Administrador)
- [x] Estados do utilizador (Passivo/Activo) através do motor de acessos
- [x] Painel administrativo com gestão de especialidades, licenças, módulos,
      disciplinas, questões e pacotes
- [x] Fluxo de pedido de pacote e activação manual de acesso pelo administrador
- [x] Landing page com planos e área do candidato
- [ ] **Fase 2** — Simulador de exames (padrão e especial) e cálculo de notas
- [ ] **Fase 3** — Histórico, analytics, recomendações e materiais permitidos
- [ ] **Fase 4** — Upload de imagens, protecção de imagens, relatórios e testes
