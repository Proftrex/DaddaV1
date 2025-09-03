# Dadda - Professional Consultation Platform

## Overview

Dadda is a real-time professional consultation platform that connects users with verified professionals for instant chat, voice, and video consultations. The platform features secure payments, KYC verification, and administrative tools for managing users and professionals.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React with TypeScript**: Modern React application with TypeScript for type safety
- **Wouter**: Lightweight client-side routing library for navigation
- **Tailwind CSS + shadcn/ui**: Utility-first CSS framework with pre-built component library
- **TanStack Query**: Server state management for API calls and caching
- **Vite**: Fast build tool and development server

### Backend Architecture
- **Express.js**: Node.js web framework handling API routes and middleware
- **TypeScript**: Type-safe server-side development
- **Drizzle ORM**: Type-safe database queries and schema management
- **PostgreSQL**: Primary database for storing application data
- **Replit Auth**: Authentication system using OpenID Connect

### Database Design
- **Users**: Core user data with account status and type (personal/professional/admin)
- **Professionals**: Extended profiles with rates, availability, and credentials
- **KYC Documents**: Verification documents and approval workflow
- **Consultations**: Active sessions between users and professionals
- **Chat Messages**: Real-time messaging within consultations
- **Wallets**: User balance management with escrow support
- **Transactions**: Payment history and financial records
- **Reports**: User reporting system for content moderation

### Authentication & Authorization
- **Replit Auth Integration**: OpenID Connect authentication flow
- **Session Management**: PostgreSQL-backed session storage
- **Role-based Access**: Different user types (personal, professional, admin)
- **Protected Routes**: Authentication middleware for API endpoints

### File Upload System
- **Object Storage**: Google Cloud Storage integration
- **Access Control**: Custom ACL system for file permissions
- **Upload Flow**: Presigned URLs for direct-to-cloud uploads
- **File Management**: Uppy.js for frontend file handling

### Real-time Features
- **Chat System**: Message polling for real-time communication
- **Availability Status**: Professional online/offline status tracking
- **Consultation Management**: Active session state management

### Payment Integration
- **Stripe**: Payment processing for consultations
- **Wallet System**: Internal balance management
- **Escrow**: Secure payment holding during consultations
- **Transaction Tracking**: Complete payment history

## External Dependencies

### Core Services
- **Neon Database**: Serverless PostgreSQL hosting
- **Replit Auth**: Authentication and user management service
- **Google Cloud Storage**: File storage and object management
- **Stripe**: Payment processing and financial transactions

### Development Tools
- **Drizzle Kit**: Database migrations and schema management
- **ESBuild**: Production build compilation
- **Vite**: Development server and asset bundling

### UI Components
- **Radix UI**: Headless component primitives
- **Lucide React**: Icon library
- **Uppy**: File upload handling
- **React Hook Form**: Form state management

### Monitoring & Development
- **Replit Cartographer**: Development environment integration
- **Runtime Error Overlay**: Development error handling