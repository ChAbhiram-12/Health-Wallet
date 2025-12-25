# Health Wallet Backend API

Express.js backend with SQLite database for the Health Wallet application.

## Setup

1. **Install dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and set your `JWT_SECRET` and other variables.

3. **Initialize database:**
   ```bash
   npm run init-db
   ```

4. **Start the server:**
   ```bash
   npm start
   ```
   
   For development with auto-reload:
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:3001`

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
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

- `POST /api/reports/upload` - Upload report file
- `GET /api/reports` - Get all reports (with optional filters)
- `GET /api/reports/:id` - Get single report
- `GET /api/reports/:id/download` - Download report file
- `PUT /api/reports/:id` - Update report metadata
- `DELETE /api/reports/:id` - Delete report

## Database Schema

- **users** - User accounts
- **sessions** - JWT token sessions
- **vitals** - Health vitals data
- **reports** - Uploaded health reports

## Authentication

All protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

Tokens expire after 7 days.

## File Uploads

Reports are stored in the `uploads/` directory. Supported formats:
- PDF (.pdf)
- Images (.jpg, .jpeg, .png)
- Documents (.doc, .docx)

Maximum file size: 10MB

