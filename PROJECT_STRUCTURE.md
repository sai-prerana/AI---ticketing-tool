# AI Support Ticketing System - Backend Project Structure

## Overview

This document describes the project structure and organization of the AI Support Ticketing System backend.

## Directory Structure

```
backend/
├── .github/
│   └── workflows/
│       └── ci.yml              # CI/CD pipeline configuration
├── dist/                        # Compiled TypeScript output
├── logs/                        # Application logs
├── src/
│   ├── config/                  # Configuration files
│   │   ├── database.ts          # MongoDB connection setup
│   │   ├── environment.ts       # Environment variables configuration
│   │   ├── redis.ts             # Redis connection setup
│   │   └── socket.ts            # Socket.IO server setup
│   ├── controllers/             # Route controllers (business logic entry points)
│   │   ├── ai.controller.ts
│   │   ├── analytics.controller.ts
│   │   ├── auth.controller.ts
│   │   ├── message.controller.ts
│   │   ├── notification.controller.ts
│   │   ├── project.controller.ts
│   │   └── ticket.controller.ts
│   ├── middleware/              # Express middleware
│   │   ├── errorHandler.ts      # Global error handler
│   │   └── requestLogger.ts     # Request logging middleware
│   ├── models/                  # MongoDB Mongoose models
│   │   ├── aiInteraction.model.ts
│   │   ├── aiPolicy.model.ts
│   │   ├── apiKey.model.ts
│   │   ├── auditLog.model.ts
│   │   ├── index.ts             # Model exports
│   │   ├── message.model.ts
│   │   ├── notification.model.ts
│   │   ├── project.model.ts
│   │   ├── projectUser.model.ts
│   │   ├── ticket.model.ts
│   │   ├── user.model.ts
│   │   └── webhook.model.ts
│   ├── routes/                  # Express route definitions
│   │   ├── ai.routes.ts
│   │   ├── analytics.routes.ts
│   │   ├── auth.routes.ts
│   │   ├── message.routes.ts
│   │   ├── notification.routes.ts
│   │   ├── project.routes.ts
│   │   └── ticket.routes.ts
│   ├── services/                # Business logic services
│   │   └── ai.service.ts
│   ├── utils/                   # Utility functions
│   │   └── logger.ts            # Winston logger setup
│   ├── validators/              # Request validation schemas
│   │   └── auth.validator.ts
│   ├── __tests__/               # Test files
│   │   └── app.test.ts
│   ├── app.ts                   # Express application setup
│   └── server.ts                # Server entry point
├── .dockerignore                # Docker ignore rules
├── .dockerignore                # Docker ignore rules
├── .env.example                 # Environment variables template
├── .eslintrc.json               # ESLint configuration
├── .gitignore                   # Git ignore rules
├── .prettierrc                  # Prettier configuration
├── docker-compose.yml           # Docker Compose configuration
├── Dockerfile                   # Docker image definition
├── jest.config.js               # Jest test configuration
├── package.json                 # Dependencies and scripts
├── package-lock.json            # Dependency lock file
├── README.md                    # Project documentation
├── tsconfig.json                # TypeScript configuration
└── PROJECT_STRUCTURE.md         # This file
```

## Core Concepts

### Configuration (`src/config/`)

Configuration files handle:
- Environment variable loading
- Database connections (MongoDB)
- Cache connections (Redis)
- Real-time communication (Socket.IO)

### Controllers (`src/controllers/`)

Controllers are the entry points for API routes. They:
- Validate incoming requests
- Call service layer for business logic
- Return responses
- Handle errors

### Middleware (`src/middleware/`)

Middleware functions:
- Process requests before controllers
- Handle cross-cutting concerns (logging, errors)
- Can modify request/response objects

### Models (`src/models/`)

Mongoose schemas define:
- Data structure
- Validation rules
- Indexes for performance
- Virtual fields and methods

### Routes (`src/routes/`)

Route definitions:
- Map HTTP methods to controllers
- Group related endpoints
- Apply middleware

### Services (`src/services/`)

Services contain:
- Business logic
- External API calls
- Complex calculations
- Data transformation

### Utils (`src/utils/`)

Utility functions:
- Logging
- Validation helpers
- Formatting
- Common operations

### Validators (`src/validators/`)

Zod schemas for:
- Request validation
- Type safety
- Error messages

## API Endpoints

### Authentication (`/api/v1/auth`)
- `POST /register` - Register new user
- `POST /login` - Login user
- `POST /logout` - Logout user
- `POST /refresh` - Refresh access token
- `POST /password/forgot` - Initiate password reset
- `POST /password/reset` - Reset password
- `POST /mfa/setup` - Setup MFA
- `POST /mfa/verify` - Verify MFA token

### Projects (`/api/v1/projects`)
- `POST /` - Create project
- `GET /` - List all projects
- `GET /:id` - Get project details
- `PATCH /:id` - Update project
- `DELETE /:id` - Delete project

### Tickets (`/api/v1/tickets`)
- `POST /` - Create ticket
- `GET /` - List tickets
- `GET /:id` - Get ticket details
- `PATCH /:id` - Update ticket
- `POST /:id/assign` - Assign ticket
- `POST /:id/close` - Close ticket
- `POST /:id/reopen` - Reopen ticket
- `POST /:id/rate` - Rate ticket

### Messages (`/api/v1/tickets/:id/messages`)
- `POST /` - Create message
- `GET /` - Get messages
- `POST /:messageId/read` - Mark as read

### AI (`/api/v1/ai`)
- `POST /respond` - Generate AI response
- `POST /escalate` - Escalate to human
- `POST /tools/execute` - Execute AI tool

### Notifications (`/api/v1/notifications`)
- `POST /send` - Send notification
- `GET /` - List notifications

### Analytics (`/api/v1/projects/:id/analytics`)
- `GET /overview` - Get overview metrics
- `GET /ai-usage` - Get AI usage stats
- `GET /agent-performance` - Get agent metrics

## Database Collections

| Collection | Description |
|------------|-------------|
| `users` | Admin and support agent users |
| `projects` | Multi-tenant projects |
| `api_keys` | API keys for external access |
| `project_users` | External user identities |
| `tickets` | Support tickets |
| `messages` | Ticket messages |
| `ai_policies` | AI behavior policies |
| `ai_interactions` | AI action logs |
| `notifications` | Notification queue |
| `webhooks` | Webhook configurations |
| `audit_logs` | Audit trail |

## Development

### Prerequisites
- Node.js 18+
- MongoDB 6+
- Redis 6+

### Setup
```bash
# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Start development server
npm run dev
```

### Build
```bash
npm run build
```

### Test
```bash
npm run test
npm run test:coverage
```

### Lint
```bash
npm run lint
npm run lint:fix
```

### Format
```bash
npm run format
```

## Docker

### Build
```bash
docker build -t ai-support-backend .
```

### Run with Docker Compose
```bash
docker-compose up -d
```

### Run Backend Only
```bash
docker run -p 3000:3000 --env-file .env ai-support-backend
```

## CI/CD

The project uses GitHub Actions for CI/CD:
- Run tests on push and pull requests
- Build and deploy on merge to main
- Code coverage reporting

## License

MIT
