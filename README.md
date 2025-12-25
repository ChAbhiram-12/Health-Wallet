# Health Wallet

A full-stack digital health management application that enables users to securely store, manage, and visualize their medical records and vital signs. Built with React, Express.js, and SQLite.

## Features

- Secure Authentication : JWT-based authentication with password hashing
- Medical Report Management : Upload, store, and download medical reports (PDF, images, documents)
- Automated PDF Parsing : Extract vital signs from PDF medical reports automatically
- Vital Signs Tracking : Monitor and visualize health vitals with interactive charts
- Modern UI : Built with React, TypeScript, and Shadcn UI components
- Local Database : SQLite database for data persistence
- Real-time Updates : Automatic vitals refresh after PDF parsing

## Technology Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for build tooling and development server
- **Tailwind CSS** for styling
- **Shadcn UI** component library
- **React Query** for server state management
- **Recharts** for data visualization
- **React Router** for navigation

### Backend
- **Node.js** with Express.js
- **SQLite3** for database
- **JWT** for authentication
- **bcryptjs** for password hashing
- **Multer** for file uploads
- **pdf-parse** for PDF text extraction



## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (version 18 or higher)
- **npm** or **yarn** package manager
- **Git** (for cloning the repository)

## Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd my-health-vault-main
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Configure Backend Environment

Create a `.env` file in the `backend/` directory:

```bash
cd backend
touch .env
```

Add the following environment variables:

```env
PORT=3001
FRONTEND_URL=http://localhost:8080
NODE_ENV=development
JWT_SECRET=your-secret-key-here-change-this-in-production
UPLOAD_DIR=./uploads
```

**Important**: Replace `your-secret-key-here-change-this-in-production` with a strong, random secret key for JWT token signing.

### 4. Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

### 5. Configure Frontend Environment

Create a `.env` file in the `frontend/` directory:

```bash
cd frontend
touch .env
```

Add the following:

```env
VITE_API_URL=http://localhost:3001/api
```

## Running the Application

### Start the Backend Server

Open a terminal and run:

```bash
cd backend
npm start
```

For development with auto-reload:

```bash
npm run dev
```

The backend server will:
- Initialize the SQLite database automatically
- Run database migrations if needed
- Start listening on port 3001

**Expected output:**
```
Connected to SQLite database
Database schema initialized
Database migrations completed
🚀 Health Wallet API server running on port 3001
📊 Database: SQLite
🌐 Environment: development
```

### Start the Frontend Development Server

Open a **new terminal** and run:

```bash
cd frontend
npm run dev
```

The frontend will start on `http://localhost:8080`

**Expected output:**
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:8080/
  ➜  Network: use --host to expose
```

### Access the Application

Open your browser and navigate to:

```
http://localhost:8080
```

## Usage Guide

### 1. Create an Account

- Navigate to the authentication page
- Click "Sign Up" and fill in your details:
  - Email address
  - Full name
  - Password
- Click "Create Account"

### 2. Upload Medical Reports

- Log in to your account
- Navigate to the **Upload** tab
- Drag and drop a PDF file or click to browse
- Supported formats: PDF, JPG, PNG, DOC, DOCX
- Maximum file size: 10MB
- Click **"Done & Parse"** to extract vital signs from PDFs

### 3. View Vitals

- Navigate to the **Vitals** tab
- View your latest vital signs:
  - Heart Rate
  - Blood Pressure
  - Temperature
  - Blood Glucose
- View trend charts showing vital signs over time

### 4. Manage Reports

- Navigate to the **Reports** tab
- View all uploaded reports
- Download reports
- Filter and search reports
- Delete reports if needed

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Authenticate user
- `POST /api/auth/logout` - Logout user (requires auth)
- `GET /api/auth/me` - Get current user profile (requires auth)
- `PUT /api/auth/profile` - Update user profile (requires auth)

### Vitals

- `GET /api/vitals` - Get all vitals (with optional filters)
- `GET /api/vitals/latest` - Get latest vitals summary
- `GET /api/vitals/trends` - Get vitals trends for charts
- `POST /api/vitals` - Create new vital entry
- `PUT /api/vitals/:id` - Update vital entry
- `DELETE /api/vitals/:id` - Delete vital entry

### Reports

- `POST /api/reports/upload` - Upload report file (multipart/form-data)
- `POST /api/reports/:id/parse` - Parse PDF and extract vitals
- `GET /api/reports` - Get all reports (with optional filters)
- `GET /api/reports/:id` - Get single report details
- `GET /api/reports/:id/download` - Download report file
- `PUT /api/reports/:id` - Update report metadata
- `DELETE /api/reports/:id` - Delete report

### Authentication

All protected routes require a JWT token in the Authorization header:

```
Authorization: Bearer <token>
```

Tokens are stored in `localStorage` and expire after 7 days.

## Database

The application uses **SQLite** for data persistence. The database file is located at:

```
backend/database/health_wallet.db
```

### Database Schema

- **users**: User accounts and authentication data
- **sessions**: JWT token sessions
- **vitals**: Health vitals data (heart rate, blood pressure, etc.)
- **reports**: Uploaded medical report metadata

### Database Management

**Backup database:**
```bash
cd backend
npm run backup
```

**View database statistics:**
```bash
npm run stats
```

**Initialize database manually:**
```bash
npm run init-db
```