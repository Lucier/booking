# Booking API — Contexto para IA

## Visão Geral

API REST para gerenciamento de reservas de auditórios/locais. Permite que usuários autenticados criem, consultem e cancelem agendamentos, validando automaticamente conflitos de horário.

## Stack Utilizada

| Tecnologia | Versão | Propósito |
|---|---|---|
| Node.js | 22 LTS | Runtime |
| NestJS | ^11 | Framework HTTP modular |
| TypeScript | ^5.7 | Tipagem estática |
| Prisma ORM | ^6 | Acesso ao banco de dados |
| PostgreSQL | 16 | Banco de dados relacional |
| Docker + Compose | — | Containerização |
| Vitest | ^2 | Testes automatizados |
| @nestjs/swagger | ^11 | Documentação OpenAPI |
| Zod | ^3.24 | Validação de entrada |
| @nestjs/jwt | ^11 | Autenticação JWT |
| bcrypt | ^5 | Hash de senhas |

## Como Rodar o Projeto

### Com Docker (recomendado)

```bash
docker-compose up --build
```

A API estará disponível em `http://localhost:3000`.  
Swagger: `http://localhost:3000/docs`

### Localmente (desenvolvimento)

1. Instalar dependências:
```bash
npm install
```

2. Configurar variáveis de ambiente:
```bash
cp .env.example .env
# Editar DATABASE_URL para apontar para seu PostgreSQL local
```

3. Executar migrations e gerar o cliente Prisma:
```bash
npm run prisma:migrate
npm run prisma:generate
```

4. Iniciar em modo desenvolvimento:
```bash
npm run dev
```

## Como Rodar os Testes

```bash
# Todos os testes
npm test

# Com cobertura
npm run test:coverage

# Interface visual
npm run test:ui
```

Os testes são unitários e usam mocks — não precisam de banco de dados.

## Estrutura de Pastas

```
booking/
├── prisma/
│   └── schema.prisma          # Modelos do banco de dados
├── src/
│   ├── main.ts                # Bootstrap + Swagger
│   ├── app.module.ts          # Módulo raiz
│   ├── common/
│   │   ├── decorators/
│   │   │   └── current-user.decorator.ts   # @CurrentUser()
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts    # Filtro global de erros
│   │   └── pipes/
│   │       └── zod-validation.pipe.ts      # Pipe de validação Zod
│   ├── prisma/
│   │   ├── prisma.module.ts   # Módulo global do Prisma
│   │   └── prisma.service.ts  # Cliente Prisma injetável
│   ├── auth/
│   │   ├── dto/               # register.dto.ts, login.dto.ts
│   │   ├── guards/            # jwt-auth.guard.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.module.ts
│   │   └── auth.service.spec.ts
│   ├── location/
│   │   ├── dto/               # create-location.dto.ts
│   │   ├── location.controller.ts
│   │   ├── location.service.ts
│   │   ├── location.repository.ts
│   │   ├── location.module.ts
│   │   └── location.service.spec.ts
│   ├── booking/
│   │   ├── dto/               # create-booking.dto.ts
│   │   ├── booking.controller.ts
│   │   ├── booking.service.ts
│   │   ├── booking.repository.ts
│   │   ├── booking.module.ts
│   │   └── booking.service.spec.ts
│   └── user/
│       ├── dto/               # update-user.dto.ts
│       ├── user.controller.ts
│       ├── user.service.ts
│       ├── user.repository.ts
│       └── user.module.ts
├── docker-compose.yaml
├── Dockerfile
├── .env / .env.example
├── vitest.config.ts
├── eslint.config.mjs
└── .prettierrc
```

## Decisões Arquiteturais

### Validação com Zod (sem class-validator)
Cada módulo define schemas Zod exportados junto ao tipo inferido. O `ZodValidationPipe` é aplicado por parâmetro no controller (`@Body(new ZodValidationPipe(schema))`), não globalmente, para permitir controle granular.

### JWT sem Passport
O `JwtAuthGuard` implementa `CanActivate` diretamente usando `JwtService`. Isso elimina a dependência do `passport-jwt` e mantém o código mais explícito.

### Dependência Circular Auth ↔ User
`AuthModule` importa `UserModule` (para `UserRepository`) e `UserModule` importa `AuthModule` (para `JwtAuthGuard`). Resolvido com `forwardRef()` em ambos os módulos.

### Tipos de Data/Hora no Prisma
- `date` → `DateTime @db.Date` — armazenado como `new Date('YYYY-MM-DDT00:00:00.000Z')`
- `start_time`/`end_time` → `DateTime @db.Time()` — armazenado como `new Date('1970-01-01THH:MM:00.000Z')`

Essa abordagem garante comparações corretas no PostgreSQL sem problemas de fuso horário.

### Módulo Global do Prisma
`PrismaModule` usa `@Global()`, tornando `PrismaService` disponível em todos os módulos sem precisar importá-lo explicitamente.

### JwtModule Global
`JwtModule.register({ global: true })` no `AuthModule` disponibiliza `JwtService` globalmente, permitindo que `JwtAuthGuard` funcione em qualquer módulo.

## Regras de Negócio Implementadas

1. **Sem sobreposição de horários**: Ao criar um agendamento, verifica se existe outro booking no mesmo local, na mesma data, com horários sobrepostos (`start_a < end_b AND end_a > start_b`).
2. **Validação start_time < end_time**: Aplicada no schema Zod com `.refine()`.
3. **Cancelamento com controle de acesso**: Um usuário só pode cancelar seus próprios agendamentos. Usuários com `role: ADMIN` podem cancelar qualquer agendamento.
4. **Emails únicos**: Validado no cadastro; retorna 409 Conflict se duplicado.
5. **Senha nunca retornada**: `UserRepository` usa `select` para excluir o campo `password` nas queries de leitura.

## Endpoints da API

### Autenticação (pública)
```
POST /auth/register   Registrar usuário
POST /auth/login      Login → retorna JWT
```

### Locais (GET público, POST/DELETE autenticado)
```
GET    /locations           Listar todos
GET    /locations/:id       Buscar por ID
POST   /locations           Criar (requer JWT)
DELETE /locations/:id       Remover (requer JWT)
```

### Agendamentos (todos autenticados)
```
POST   /bookings                        Criar agendamento
GET    /bookings                        Listar todos
GET    /bookings/me                     Meus agendamentos
GET    /bookings/availability           Disponibilidade (?locationId=&date=YYYY-MM-DD)
GET    /bookings/location/:locationId   Agendamentos por local
GET    /bookings/:id                    Buscar por ID
DELETE /bookings/:id                    Cancelar agendamento
```

### Usuários (todos autenticados)
```
GET    /users        Listar todos
GET    /users/me     Meu perfil
GET    /users/:id    Buscar por ID
PATCH  /users/me     Atualizar meu perfil
DELETE /users/:id    Remover usuário
```

## Exemplos de Uso da API

### 1. Registrar usuário
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name": "João Silva", "email": "joao@example.com", "password": "senha123"}'
```

### 2. Login
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "joao@example.com", "password": "senha123"}'
# Resposta: { "access_token": "eyJ...", "user": { ... } }
```

### 3. Criar local (com token)
```bash
curl -X POST http://localhost:3000/locations \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name": "Auditório Principal"}'
```

### 4. Criar agendamento
```bash
curl -X POST http://localhost:3000/bookings \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "location_id": "<uuid-do-local>",
    "date": "2024-06-20",
    "start_time": "09:00",
    "end_time": "11:00"
  }'
```

### 5. Verificar disponibilidade
```bash
curl "http://localhost:3000/bookings/availability?locationId=<uuid>&date=2024-06-20" \
  -H "Authorization: Bearer <token>"
```

### 6. Cancelar agendamento
```bash
curl -X DELETE http://localhost:3000/bookings/<booking-id> \
  -H "Authorization: Bearer <token>"
```

## Variáveis de Ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `DATABASE_URL` | `postgresql://booking:booking@localhost:5432/booking` | String de conexão do PostgreSQL |
| `PORT` | `3000` | Porta da API |
| `JWT_SECRET` | — | Segredo para assinar tokens JWT |
| `JWT_EXPIRES_IN` | `1h` | Tempo de expiração do JWT |
