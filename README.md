# 🏠 ShareBnb - Property Rental Platform

<div align="center">

![ShareBnb Logo](https://img.shields.io/badge/ShareBnb-Property%20Rental-blue?style=for-the-badge)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)

**A full-stack property rental platform similar to Airbnb, built with modern web technologies**

🔗 **Repository**: [https://github.com/NotSoEthicalGuy/Sharebnb1](https://github.com/NotSoEthicalGuy/Sharebnb1)

[Features](#-features) • [Tech Stack](#-tech-stack) • [Installation](#-installation) • [API Documentation](#-api-documentation) • [Project Structure](#-project-structure)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
  - [Core Features](#-core-features)
  - [Advanced Features](#-advanced-features)
  - [Admin Features](#-admin-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Installation](#-installation)
- [Database Schema](#-database-schema)
- [API Documentation](#-api-documentation)
- [State Management & API](#-state-management--api)
- [Security Features](#-security-features)
- [Real-time Features](#-real-time-features)
- [License](#-license)

---

## 🎯 Overview

ShareBnb is a comprehensive property rental platform that connects property owners (hosts) with travelers seeking accommodations. The platform provides a seamless experience for browsing properties, making bookings, managing reservations, and communicating with hosts/guests through real-time chat.

### Key Highlights

- ✅ **Full-stack application** with NestJS backend and React frontend
- ✅ **Real-time chat system** powered by Socket.IO
- ✅ **Comprehensive admin panel** for platform moderation
- ✅ **JWT-based authentication** with role-based access control
- ✅ **Redux state management** (25% of application state)
- ✅ **GraphQL API integration** (25% of API calls)
- ✅ **Face recognition** using Face-API.js (high-level feature)
- ✅ **Responsive design** with modern UI/UX

---

## ✨ Features

### 🔥 Core Features

#### 1. **User Authentication & Authorization**
- User registration and login with JWT tokens
- Role-based access control (User, Host, Admin)
- Secure password hashing with bcrypt
- HTTP-only cookies for token storage
- Session management and auto-logout

#### 2. **Property Management**
- Create, edit, and delete property listings
- Multiple image uploads with primary image selection
- Property search and filtering
- Property details with image galleries
- Property availability calendar
- Property statistics (views, bookings, reviews)

#### 3. **Booking System**
- Real-time availability checking
- Booking creation and management
- Booking status tracking (pending, confirmed, cancelled, completed)
- Host booking management dashboard
- Guest booking history
- Automatic booking confirmation

#### 4. **Review & Rating System**
- Post-booking reviews and ratings
- Property rating aggregation
- Review moderation
- User review history
- Average rating calculations

#### 5. **User Profiles**
- User profile management
- Avatar upload and display
- Host verification system
- User bio and contact information
- Profile viewing for other users

---

### 🚀 Advanced Features

#### 6. **Real-Time Chat System**
- One-to-one user messaging
- Real-time message delivery via Socket.IO
- Message read receipts
- Typing indicators
- Online/offline status
- Unread message notifications
- Chat history persistence
- Profile pictures in conversations

#### 7. **Admin Moderation System**
- **User Management**
  - View all users
  - Ban/unban users with reasons
  - User role management
  - User activity monitoring
  
- **Property Moderation**
  - View all properties (including inactive)
  - Approve/reject property listings
  - Edit or delete properties
  - Property statistics overview
  
- **Booking Management**
  - View all bookings
  - Cancel bookings
  - Booking analytics
  
- **Review Moderation**
  - View all reviews
  - Delete inappropriate reviews
  - Review statistics
  
- **Chat Moderation**
  - View all conversations
  - View messages in conversations
  - Delete individual messages
  - Delete entire conversations
  - Block communication between users

#### 8. **Ban System**
- User ban enforcement across the platform
- Ban reason tracking
- Ban date logging
- Automatic access restriction for banned users
- Admin immunity to bans
- Clear error messages for banned users

#### 9. **State Management (Redux)**
- Centralized state management for 25% of application state
- Auth state management
- Chat state management
- Notifications state
- Search and filter state
- Favorites management

#### 10. **GraphQL API Integration**
- GraphQL queries for 25% of API calls
- Apollo Client integration
- Analytics queries
- Dashboard data queries
- Efficient data fetching

#### 11. **Face Recognition (High-Level Feature)**
- Face detection using Face-API.js
- User identity verification
- Real-time face recognition
- Model loading and initialization

---

### 🛡️ Admin Features

#### Admin Dashboard
- Comprehensive admin panel
- User management interface
- Property moderation tools
- Booking oversight
- Review moderation
- Chat moderation panel
- Platform statistics
- Real-time updates

#### Admin Capabilities
- Full CRUD operations on all entities
- Ban/unban users with detailed reasons
- Property approval/rejection
- Message and conversation deletion
- User role assignment
- Platform-wide moderation

---

## 🛠️ Tech Stack

### Backend
- **Framework**: NestJS 10.x
- **Language**: TypeScript
- **Database**: PostgreSQL
- **ORM**: Native PostgreSQL (pg)
- **Authentication**: JWT (Passport.js)
- **WebSockets**: Socket.IO
- **API Documentation**: Swagger/OpenAPI
- **GraphQL**: Apollo Server
- **File Upload**: Multer
- **Validation**: class-validator, class-transformer

### Frontend
- **Framework**: React 19.x
- **Language**: JavaScript (JSX)
- **Build Tool**: Vite
- **State Management**: Redux Toolkit
- **GraphQL Client**: Apollo Client
- **Routing**: React Router DOM
- **Styling**: Tailwind CSS
- **WebSockets**: Socket.IO Client
- **HTTP Client**: Axios
- **Face Recognition**: Face-API.js

### Development Tools
- **Package Manager**: npm
- **Version Control**: Git
- **Code Quality**: ESLint
- **Type Checking**: TypeScript (backend)

---

## 📁 Project Structure

```
ShareBnb/
├── api/                          # NestJS Backend
│   ├── src/
│   │   ├── auth/                 # Authentication module
│   │   │   ├── jwt.strategy.ts
│   │   │   ├── jwt-auth.guard.ts
│   │   │   ├── ban.guard.ts
│   │   │   └── admin.guard.ts
│   │   ├── users/                # User management
│   │   ├── properties/           # Property management
│   │   ├── bookings/             # Booking system
│   │   ├── reviews/              # Review system
│   │   ├── chat/                 # Real-time chat
│   │   │   ├── chat.gateway.ts   # Socket.IO gateway
│   │   │   ├── chat.service.ts
│   │   │   └── chat.controller.ts
│   │   ├── admin/                # Admin panel
│   │   ├── notifications/        # Notification system
│   │   ├── database/             # Database module
│   │   └── common/               # Shared utilities
│   ├── migrations/               # Database migrations
│   └── uploads/                  # File uploads
│       ├── avatars/
│       └── properties/
│
├── client/                       # React Frontend
│   ├── src/
│   │   ├── pages/                # Page components
│   │   │   ├── admin/            # Admin pages
│   │   │   ├── ChatPage.jsx
│   │   │   ├── PropertyDetailPage.jsx
│   │   │   └── ...
│   │   ├── components/           # Reusable components
│   │   ├── store/                # Redux store
│   │   │   └── slices/           # Redux slices
│   │   ├── graphql/              # GraphQL queries
│   │   ├── config/               # Configuration
│   │   └── utils/                # Utility functions
│   └── public/                   # Static assets
│
└── README.md                     # This file
```

---

## 🚀 Installation

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

### Backend Setup

1. **Navigate to the API directory**
   ```bash
   cd api
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env` file in the `api` directory:
   ```env
   PORT=4000
   DATABASE_URL=postgresql://username:password@localhost:5432/sharebnb
   JWT_SECRET=your-secret-key-here
   NODE_ENV=development
   ```

4. **Set up the database**
   ```bash
   # Run database migrations
   psql -U username -d sharebnb -f migrations/add_ban_fields_to_users.sql
   psql -U username -d sharebnb -f migrations/add_chat_tables.sql
   ```

5. **Start the development server**
   ```bash
   npm run start:dev
   ```

   The API will be available at `http://localhost:4000`
   - API Base: `http://localhost:4000/api`
   - Swagger Docs: `http://localhost:4000/api/docs`
   - GraphQL Playground: `http://localhost:4000/api/graphql`

### Frontend Setup

1. **Navigate to the client directory**
   ```bash
   cd client
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env` file in the `client` directory:
   ```env
   VITE_API_BASE_URL=http://localhost:4000
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

   The frontend will be available at `http://localhost:5173`

### Database Setup

1. **Create PostgreSQL database**
   ```sql
   CREATE DATABASE sharebnb;
   ```

2. **Run the setup script**
   ```bash
   cd api
   node setup-db.js
   ```

3. **Run migrations**
   ```bash
   # Apply all migrations in order
   psql -U username -d sharebnb -f migrations/add_ban_fields_to_users.sql
   psql -U username -d sharebnb -f migrations/add_chat_tables.sql
   ```

---

## 🗄️ Database Schema

### Core Tables

- **users**: User accounts with roles, ban status, and profile information
- **properties**: Property listings with details, pricing, and availability
- **property_images**: Property image storage with primary image flag
- **bookings**: Reservation records with status tracking
- **reviews**: User reviews and ratings for properties
- **notifications**: System notifications for users
- **conversations**: Chat conversation metadata
- **messages**: Individual chat messages with read status

### Key Relationships

- Users → Properties (One-to-Many)
- Users → Bookings (One-to-Many)
- Properties → Bookings (One-to-Many)
- Properties → Reviews (One-to-Many)
- Users → Reviews (One-to-Many)
- Users → Conversations (Many-to-Many via participants)
- Conversations → Messages (One-to-Many)

### Database Features

- Foreign key constraints
- Indexes for performance
- Check constraints for data integrity
- Cascade deletes for related records
- Timestamp tracking (created_at, updated_at)

---

## 📚 API Documentation

### REST API Endpoints

The API is fully documented using Swagger/OpenAPI. Access the interactive documentation at:
```
http://localhost:4000/api/docs
```

### Main API Endpoints

#### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

#### Properties
- `GET /api/properties` - List all properties
- `GET /api/properties/:id` - Get property details
- `POST /api/properties` - Create property (Host only)
- `PUT /api/properties/:id` - Update property (Owner only)
- `DELETE /api/properties/:id` - Delete property (Owner only)
- `POST /api/properties/:id/images` - Upload property images

#### Bookings
- `GET /api/bookings` - Get user bookings
- `POST /api/bookings` - Create booking
- `PUT /api/bookings/:id` - Update booking
- `DELETE /api/bookings/:id` - Cancel booking

#### Reviews
- `GET /api/reviews/property/:id` - Get property reviews
- `POST /api/reviews` - Create review
- `PUT /api/reviews/:id` - Update review
- `DELETE /api/reviews/:id` - Delete review

#### Chat
- `GET /api/chat/conversations` - Get user conversations
- `GET /api/chat/unread-count` - Get unread message count
- `POST /api/chat/conversations` - Create or get conversation
- `GET /api/chat/conversations/:id/messages` - Get conversation messages
- `POST /api/chat/conversations/:id/messages` - Send message
- `PUT /api/chat/conversations/:id/read` - Mark messages as read

#### Admin
- `GET /api/admin/users` - Get all users
- `POST /api/admin/users/:id/ban` - Ban user
- `POST /api/admin/users/:id/unban` - Unban user
- `GET /api/admin/properties` - Get all properties
- `GET /api/admin/bookings` - Get all bookings
- `GET /api/admin/reviews` - Get all reviews
- `GET /api/admin/chat/conversations` - Get all conversations
- `DELETE /api/admin/messages/:id` - Delete message
- `DELETE /api/admin/conversations/:id` - Delete conversation

### GraphQL API

GraphQL endpoint: `http://localhost:4000/api/graphql`

**Queries:**
- `analytics` - Platform analytics
- `dashboard` - Dashboard data
- `userStats` - User statistics

---

## 🔄 State Management & API

### Redux State Management (25%)

The following application state is managed using Redux:

- **Authentication State** (`authSlice`)
  - User information
  - Login status
  - Token management
  - User roles

- **Chat State** (`chatSlice`)
  - Conversations list
  - Unread message counts
  - Real-time updates

- **Notifications State** (`notificationsSlice`)
  - Notification list
  - Unread notification count
  - Notification management

- **Search State** (`searchSlice`)
  - Search filters
  - Search results
  - Filter state

- **Favorites State** (`favoritesSlice`)
  - Favorite properties
  - Favorite management

### GraphQL API (25%)

The following API calls use GraphQL:

- **Analytics Queries**
  - Platform statistics
  - User analytics
  - Property analytics

- **Dashboard Queries**
  - Host dashboard data
  - Admin dashboard data
  - Booking statistics

---

## 🔒 Security Features

### Authentication & Authorization
- JWT token-based authentication
- HTTP-only cookies for secure token storage
- Role-based access control (RBAC)
- Password hashing with bcrypt (salt rounds: 10)
- Token expiration and refresh

### Security Guards
- `JwtAuthGuard`: Validates JWT tokens
- `BanGuard`: Prevents banned users from accessing protected routes
- `AdminGuard`: Restricts admin-only endpoints

### Input Validation
- Request validation using class-validator
- SQL injection prevention (parameterized queries)
- XSS protection
- File upload validation (type and size)

### Error Handling
- Global exception filters
- Structured error responses
- Error logging
- User-friendly error messages

---

## ⚡ Real-time Features

### Socket.IO Integration

#### Chat System
- Real-time message delivery
- Typing indicators
- Online/offline status
- Read receipts
- Unread count updates
- Conversation updates

#### Connection Management
- JWT authentication for WebSocket connections
- Automatic reconnection
- Connection state tracking
- User presence management

---

## 📝 License

This project is licensed under the ISC License.

---

## 👨‍💻 Author

**Your Name**
- GitHub: [@NotSoEthicalGuy](https://github.com/NotSoEthicalGuy)

---


<div align="center">

**Made with ❤️ using NestJS and React**

⭐ Star this repo if you find it helpful!

</div>
