# Overview

ReportFlow is a comprehensive reporting automation platform that connects to various project management tools (Trello, Asana, GitHub) to generate and distribute automated reports. The application features a React frontend with TypeScript, an Express.js backend, and PostgreSQL database using Drizzle ORM. The platform provides AI-powered insights, customizable report templates, scheduled report generation, and email distribution capabilities.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for build tooling
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent design
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation for type-safe form management
- **UI Components**: Radix UI primitives for accessible, headless components

## Backend Architecture
- **Runtime**: Node.js with Express.js framework using ES modules
- **Language**: TypeScript for type safety across the entire stack
- **API Design**: RESTful API with structured error handling and request logging
- **File Structure**: Modular service-based architecture separating concerns (integrations, reports, ML, email)
- **Development**: tsx for TypeScript execution in development, esbuild for production builds

## Data Storage Solutions
- **Primary Database**: PostgreSQL accessed via Neon serverless driver
- **ORM**: Drizzle ORM for type-safe database operations and migrations
- **Schema Management**: Shared schema definitions between client and server
- **Session Storage**: PostgreSQL-based session store using connect-pg-simple

## Authentication and Authorization
- **OAuth Integration**: Support for Trello, Asana, and GitHub OAuth flows
- **Session Management**: Express sessions with PostgreSQL storage
- **User Management**: Role-based access with user preferences and behavior tracking

## External Service Integrations
- **Project Management APIs**: Direct integration with Trello, Asana, and GitHub APIs
- **Email Service**: SMTP-based email delivery with configurable providers
- **AI/ML Services**: Custom ML service for generating insights and recommendations
- **Development Tools**: Replit integration for development environment support

## Key Design Patterns
- **Shared Type Definitions**: Common schema and types shared between frontend and backend
- **Service Layer Pattern**: Business logic encapsulated in dedicated service classes
- **Component Composition**: Reusable UI components with consistent prop interfaces
- **Error Boundary Pattern**: Structured error handling with user-friendly messaging
- **Reactive Data Flow**: Query-based state management with automatic cache invalidation

# External Dependencies

## Core Technologies
- **Database**: PostgreSQL (via Neon serverless)
- **Email**: SMTP services (Gmail, custom providers)
- **Authentication**: OAuth providers (Trello, Asana, GitHub)

## Development Tools
- **Build System**: Vite with TypeScript compilation
- **Package Manager**: npm with lockfile for dependency management
- **Development Environment**: Replit with runtime error overlay and cartographer

## Third-Party APIs
- **Trello API**: Board and card data synchronization
- **Asana API**: Project and task management integration  
- **GitHub API**: Repository and commit tracking
- **SMTP Providers**: Email delivery services

## UI and Styling
- **Design System**: shadcn/ui with Radix UI primitives
- **Fonts**: Google Fonts (Inter, DM Sans, Fira Code, Geist Mono)
- **Icons**: Lucide React icon library
- **Styling**: Tailwind CSS with custom design tokens