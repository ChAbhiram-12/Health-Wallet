# How to Start the Backend Server

## Quick Start

1. Open a terminal/command prompt
2. Navigate to the backend directory:
   ```bash
   cd backend
   ```
3. Start the server:
   ```bash
   npm start
   ```

You should see:
```
🚀 Health Wallet API server running on port 3001
📊 Database: SQLite
🌐 Environment: development
```

## Troubleshooting

If the server doesn't start:
- Make sure you're in the `backend` directory
- Check that `node_modules` exists (run `npm install` if needed)
- Check that port 3001 is not already in use
- Verify the `.env` file exists in the `backend` directory

## Verify Backend is Running

Open a browser and go to: http://localhost:3001/health

You should see: `{"status":"ok","message":"Health Wallet API is running"}`

