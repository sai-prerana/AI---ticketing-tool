# AI Support Ticketing System - Backend

Node.js + Express + TypeScript backend for the AI Support Ticketing System.

## Project Structure

```
backend/
├── src/
│   ├── config/          # Configuration files (database, redis, socket, environment)
│   ├── controllers/     # Route controllers
│   ├── middleware/      # Express middleware (error handling, logging, etc.)
│   ├── models/          # MongoDB Mongoose models
│   ├── routes/          # Express route definitions
│   ├── services/        # Business logic services
│   ├── utils/           # Utility functions (logger, validators, etc.)
│   ├── validators/      # Request validation schemas
│   ├── app.ts           # Express application setup
│   └── server.ts        # Server entry point
├── dist/                # Compiled TypeScript output
├── logs/                # Application logs
├── .env.example         # Environment variables template
├── .eslintrc.json       # ESLint configuration
├── .prettierrc          # Prettier configuration
├── package.json         # Dependencies and scripts
└── tsconfig.json        # TypeScript configuration
```

## Features

- **Authentication & User Management**: Register, login, MFA, password reset
- **Multi-Tenant Project Management**: Projects, API keys, branding
- **Ticketing System**: Create, manage, assign, close tickets
- **Messaging & Real-Time Chat**: Messages with Socket.io
- **AI Engine**: AI responses, tool execution, escalation
- **Notifications & Webhooks**: Email, push, webhook delivery
- **Analytics & Audit Logging**: Metrics and audit trails

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: MongoDB (Mongoose ODM)
- **Caching/Queue**: Redis
- **Real-time**: Socket.io
- **Authentication**: JWT
- **Logging**: Winston
- **Validation**: Zod

## Getting Started

### Prerequisites

- Node.js 18+ 
- MongoDB 6+
- Redis 6+

### Installation

1. Clone the repository
2. Install dependencies:
```bash
npm install
```

3. Create `.env` file from `.env.example`:
```bash
cp .env.example .env
```

4. Update environment variables in `.env`:
```
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/ai-support-ticketing
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=your-super-secret-jwt-key
```

5. Start the development server:
```bash
npm run dev
```

The server will start on `http://localhost:3000`

## Available Scripts

- `npm run build` - Compile TypeScript to JavaScript
- `npm run start` - Start production server
- `npm run dev` - Start development server with auto-restart
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Run ESLint with auto-fix
- `npm run format` - Format code with Prettier
- `npm run test` - Run tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Run tests with coverage

## API Documentation

Once the server is running, you can access:

- Health check: `GET /health`
- API endpoints: `GET /api/v1/*`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| NODE_ENV | Environment (development/production) | development |
| PORT | Server port | 3000 |
| MONGODB_URI | MongoDB connection string | mongodb://localhost:27017/ai-support-ticketing |
| REDIS_HOST | Redis host | localhost |
| REDIS_PORT | Redis port | 6379 |
| JWT_SECRET | JWT secret key | (required) |
| AI_SERVICE_URL | AI service URL | http://localhost:8000 |

## License

MIT
