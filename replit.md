# replit.md

## Overview

CodeCollab is a real-time collaborative coding platform designed for educational environments. The application enables teachers to create coding sessions where students can join and work on programming problems together. Teachers can monitor student progress in real-time, view their code, and provide guidance during live coding sessions.

The platform features a split architecture with a React frontend using shadcn/ui components and an Express.js backend with WebSocket support for real-time collaboration. Students join sessions through short URLs and can write, execute, and test code in multiple programming languages while teachers observe and assist.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript, built using Vite for fast development and optimized builds
- **UI Library**: shadcn/ui components based on Radix UI primitives with Tailwind CSS for consistent design
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: Custom WebSocket hook for live collaboration features

### Backend Architecture
- **Framework**: Express.js with TypeScript running on Node.js
- **Real-time Features**: WebSocket server using the 'ws' library for live code collaboration and participant monitoring
- **API Design**: RESTful endpoints for session management, user authentication, problem CRUD operations, and code execution
- **Session Management**: In-memory storage with plans for database persistence using Drizzle ORM

### Data Storage Solutions
- **ORM**: Drizzle ORM configured for PostgreSQL with type-safe database operations
- **Database**: PostgreSQL (configured via DATABASE_URL environment variable)
- **Schema Design**: 
  - Users table with role-based access (admin/student)
  - Sessions table with short URL generation for easy joining
  - Participants table tracking real-time coding status and device identifiers
  - Problems table for coding challenges with metadata
  - Code executions table for tracking submission history
- **Current Implementation**: In-memory storage (MemStorage) for development with database-ready interfaces

### Authentication and Authorization
- **Authentication**: Simple username/password authentication system
- **Session Management**: Role-based access control distinguishing between admin (teachers) and student roles
- **Security**: 
  - Basic input validation using Zod schemas
  - Device-based session protection: prevents students from joining sessions in multiple browsers or tabs
  - Browser fingerprinting for device identification (using canvas, user agent, screen properties)
  - Forced disconnection with WebSocket notifications when users attempt to join from different devices

### Code Execution Architecture
- **Execution Engine**: Planned integration for secure code execution in multiple programming languages (Python, JavaScript, etc.)
- **Safety Measures**: Input validation and planned sandboxing for secure code execution
- **Real-time Updates**: WebSocket-based status updates during code execution

## External Dependencies

### Core Framework Dependencies
- **@tanstack/react-query**: Server state management and caching
- **wouter**: Lightweight client-side routing
- **react**: Frontend framework with hooks and modern patterns

### UI and Styling
- **@radix-ui/react-***: Comprehensive set of accessible UI primitives
- **tailwindcss**: Utility-first CSS framework for consistent styling
- **class-variance-authority**: Type-safe variant creation for component styling
- **lucide-react**: Modern icon library for consistent iconography

### Development and Build Tools
- **vite**: Fast build tool and development server
- **typescript**: Type safety and enhanced developer experience
- **drizzle-orm**: Type-safe database ORM with PostgreSQL support
- **drizzle-kit**: Database migration and schema management tools

### Database and Validation
- **@neondatabase/serverless**: PostgreSQL serverless driver
- **drizzle-zod**: Integration between Drizzle ORM and Zod for schema validation
- **zod**: Runtime type validation and schema definition

### Real-time Communication
- **ws**: WebSocket implementation for real-time collaboration features
- **Custom WebSocket hooks**: Abstraction layer for managing WebSocket connections with reconnection logic

### Form Handling and Utilities
- **react-hook-form**: Performant form handling with validation
- **@hookform/resolvers**: Integration with Zod for form validation
- **date-fns**: Date manipulation and formatting utilities
- **nanoid**: Secure URL-friendly unique ID generation for session short URLs