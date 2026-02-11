# 🌍 Metaverse Platform

A modern 3D metaverse platform built with TypeScript, React, and WebSocket real-time connectivity. Create, explore, and interact in virtual spaces with multiplayer functionality.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5+-blue.svg)
![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)

## ✨ Features

- 🎮 **Real-time Multiplayer** - WebSocket-based live interactions
- 🏗️ **3D Virtual Spaces** - Create and customize metaverse environments
- 👤 **User Avatars** - Personalized virtual identities
- 🗺️ **Interactive Maps** - Dynamic world exploration
- 🔐 **Secure Authentication** - JWT-based user system
- 📱 **Responsive UI** - Modern React frontend with Tailwind CSS
- 🚀 **Monorepo Architecture** - Scalable codebase with Turbo
- 🗄️ **Database Persistence** - PostgreSQL with Prisma ORM

## 🏗️ Architecture

```
metaverse/
├── apps/
│   ├── frontend/     # React + Vite frontend (Port 5173)
│   ├── http/         # Node.js + Express API (Port 3000)
│   └── ws/           # WebSocket server (Port 3001)
├── packages/
│   ├── db/           # Prisma database schema
│   ├── ui/           # Shared UI components
│   ├── eslint-config/    # ESLint configurations
│   └── typescript-config/ # TypeScript configurations
└── tests/            # Test suites
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- pnpm 8+
- PostgreSQL database (Neon recommended)

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/ivishal-g/metaverse-game.git
cd metaverse-game/metaverse
```

2. **Install dependencies**
```bash
pnpm install
```

3. **Environment Setup**
```bash
# Copy environment files
cp .env.example .env
cp apps/http/.env.example apps/http/.env
cp apps/frontend/.env.example apps/frontend/.env
cp apps/ws/.env.example apps/ws/.env
cp packages/db/.env.example packages/db/.env

# Update with your database URL
DATABASE_URL="postgresql://your-database-url"
```

4. **Database Setup**
```bash
cd packages/db
npx prisma generate
npx prisma db push
cd ../..
```

5. **Start Development**
```bash
pnpm dev
```

### Access Points
- **Frontend**: http://localhost:5173
- **API**: http://localhost:3000
- **WebSocket**: ws://localhost:3001

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Phaser** - Game engine

### Backend
- **Node.js** - Runtime
- **Express** - HTTP server
- **WebSocket** - Real-time communication
- **Prisma** - Database ORM
- **JWT** - Authentication

### Database
- **PostgreSQL** - Primary database
- **Neon** - Cloud hosting (recommended)

### DevOps
- **Turbo** - Monorepo manager
- **pnpm** - Package manager
- **ESLint** - Code linting
- **Prettier** - Code formatting

## 📁 Project Structure

### Apps
- **frontend/** - React application with 3D game components
- **http/** - REST API server for user management and spaces
- **ws/** - WebSocket server for real-time multiplayer

### Packages
- **db/** - Prisma schema and database client
- **ui/** - Reusable React components
- **eslint-config/** - Shared ESLint configurations
- **typescript-config/** - TypeScript path mappings

## 🎮 API Endpoints

### Authentication
- `POST /api/v1/signup` - User registration
- `POST /api/v1/signin` - User login

### Spaces
- `GET /api/v1/space` - List user spaces
- `POST /api/v1/space` - Create new space
- `GET /api/v1/space/:id` - Get space details

### Elements
- `GET /api/v1/element` - List available elements
- `POST /api/v1/element` - Create custom element

## 🔧 Development Commands

```bash
# Install dependencies
pnpm install

# Start all services in development
pnpm dev

# Build all packages
pnpm build

# Lint code
pnpm lint

# Format code
pnpm format

# Database operations
cd packages/db
npx prisma generate      # Generate Prisma client
npx prisma db push      # Push schema to database
npx prisma studio       # Open database GUI
```

## 🗄️ Database Schema

The application uses PostgreSQL with the following main models:

- **User** - User accounts and authentication
- **Space** - Virtual 3D environments
- **Element** - Interactive 3D objects
- **Avatar** - User virtual representations
- **Map** - Predefined world layouts

## 🌐 Environment Variables

### Required Variables
```bash
# Database
DATABASE_URL="postgresql://..."

# Server Ports
PORT=3000
WS_PORT=3001

# Frontend URLs
NEXT_PUBLIC_API_URL="http://localhost:3000"
NEXT_PUBLIC_WS_URL="ws://localhost:3001"

# Security
JWT_SECRET="your-jwt-secret"
```

## 🚀 Deployment

### Frontend (Vercel/Netlify)
```bash
cd apps/frontend
pnpm build
# Deploy dist/ folder
```

### Backend (Railway/Heroku)
```bash
cd apps/http
pnpm build
# Deploy dist/ folder with Node.js
```

### Database (Neon/Supabase)
1. Create PostgreSQL database
2. Update `DATABASE_URL` in environment
3. Run `npx prisma db push`

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Prisma](https://www.prisma.io/) - Modern database toolkit
- [Turbo](https://turbo.build/) - Monorepo build system
- [Phaser](https://phaser.io/) - HTML5 game framework
- [Neon](https://neon.tech/) - PostgreSQL cloud platform

## 📞 Support

For support and questions:
- Create an [Issue](https://github.com/ivishal-g/metaverse-game/issues)
- Join our [Discord](https://discord.gg/your-server)
- Follow us on [Twitter](https://twitter.com/your-handle)

---

⭐ If you like this project, please give it a star!
