# Quick Start Guide

## Prerequisites

- Node.js 18+
- MongoDB 6+
- Redis 6+

## Installation

1. **Clone the repository**
   ```bash
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start MongoDB and Redis**
   ```bash
   docker-compose up -d mongodb redis
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Access the API**
   - Health check: http://localhost:3000/health
   - API: http://localhost:3000/api/v1

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server with auto-restart |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Run ESLint with auto-fix |
| `npm run format` | Format code with Prettier |
| `npm run test` | Run tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with coverage |

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment (development/production) | development |
| `PORT` | Server port | 3000 |
| `MONGODB_URI` | MongoDB connection string | mongodb://localhost:27017/ai-support-ticketing |
| `REDIS_HOST` | Redis host | localhost |
| `REDIS_PORT` | Redis port | 6379 |
| `JWT_SECRET` | JWT secret key | (required) |
| `AI_SERVICE_URL` | AI service URL | http://localhost:8000 |

## API Endpoints

### Health Check
```
GET /health
```

### Authentication
```
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/logout
POST /api/v1/auth/refresh
POST /api/v1/auth/password/forgot
POST /api/v1/auth/password/reset
POST /api/v1/auth/mfa/setup
POST /api/v1/auth/mfa/verify
```

### Projects
```
POST /api/v1/projects
GET /api/v1/projects
GET /api/v1/projects/:id
PATCH /api/v1/projects/:id
DELETE /api/v1/projects/:id
```

### Tickets
```
POST /api/v1/tickets
GET /api/v1/tickets
GET /api/v1/tickets/:id
PATCH /api/v1/tickets/:id
POST /api/v1/tickets/:id/assign
POST /api/v1/tickets/:id/close
POST /api/v1/tickets/:id/reopen
POST /api/v1/tickets/:id/rate
```

### Messages
```
POST /api/v1/tickets/:id/messages
GET /api/v1/tickets/:id/messages
POST /api/v1/tickets/:id/messages/:messageId/read
```

### AI
```
POST /api/v1/ai/respond
POST /api/v1/ai/escalate
POST /api/v1/ai/tools/execute
```

### Notifications
```
POST /api/v1/notifications/send
GET /api/v1/notifications
```

### Analytics
```
GET /api/v1/projects/:id/analytics/overview
GET /api/v1/projects/:id/analytics/ai-usage
GET /api/v1/projects/:id/analytics/agent-performance
```

## Docker

### Build Image
```bash
docker build -t ai-support-backend .
```

### Run Container
```bash
docker run -p 3000:3000 --env-file .env ai-support-backend
```

### Run with Docker Compose
```bash
docker-compose up -d
```

## Development

### Code Quality
```bash
# Lint
npm run lint

# Format
npm run format

# Test
npm run test

# Build
npm run build
```

## Troubleshooting

### Port already in use
```bash
# Change PORT in .env file
PORT=3001
```

### MongoDB connection failed
```bash
# Ensure MongoDB is running
docker-compose up -d mongodb
```

### Redis connection failed
```bash
# Ensure Redis is running
docker-compose up -d redis
```

## Next Steps

1. Implement authentication logic
2. Implement project management
3. Implement ticket management
4. Implement messaging
5. Implement AI integration
6. Implement notifications
7. Implement analytics

## Support

For issues and questions, please open an issue on GitHub.
