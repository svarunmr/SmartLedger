# SmartLedgerAI - Backend & Frontend Integration Setup

## Overview

This document provides complete setup and testing instructions for the SmartLedgerAI backend and frontend integration.

## Project Structure

```
smartledgerai/
├── backend/          # Django REST API
│   ├── autofinance/  # Main Django project
│   ├── core/         # Main app with all APIs
│   ├── manage.py
│   └── requirements.txt
├── frontend/         # React + Vite
│   ├── src/
│   │   ├── services/     # API service layer
│   │   ├── pages/        # All pages
│   │   ├── components/   # React components
│   │   └── api.js        # Unified API exports
│   ├── package.json
│   └── vite.config.js
```

## Setup Instructions

### Backend Setup

1. **Navigate to backend directory:**

   ```
   cd backend
   ```

2. **Create virtual environment:**

   ```
   python -m venv venv
   source venv/Scripts/activate  # On Windows
   # or
   source venv/bin/activate      # On macOS/Linux
   ```

3. **Install dependencies:**

   ```
   pip install -r requirements.txt
   ```

4. **Create .env file** (if not exists):

   ```
   DEBUG=True
   SECRET_KEY=your-secret-key-here
   GEMINI_API_KEY=your-gemini-api-key
   ```

5. **Run migrations:**

   ```
   python manage.py migrate
   ```

6. **Create superuser:**

   ```
   python manage.py createsuperuser
   ```

7. **Run development server:**
   ```
   python manage.py runserver
   ```
   Backend will run on: http://127.0.0.1:8000

### Frontend Setup

1. **Navigate to frontend directory:**

   ```
   cd frontend
   ```

2. **Install dependencies:**

   ```
   npm install
   ```

3. **Create .env file** (should already exist):

   ```
   VITE_API_URL=http://127.0.0.1:8000
   ```

4. **Run development server:**
   ```
   npm run dev
   ```
   Frontend will run on: http://localhost:5173

## Available APIs

### Authentication

- `POST /auth/users/` - Register user
- `POST /auth/jwt/create/` - Login
- `GET /auth/users/me/` - Get current user
- `POST /api/user/update/` - Update user profile

### Transactions

- `GET /api/transactions/` - List transactions (paginated)
- `POST /api/transactions/` - Create transaction
- `PATCH /api/transactions/{id}/` - Update transaction
- `DELETE /api/transactions/{id}/` - Delete transaction

### Image to Transaction (OCR)

- `POST /api/image-to-transaction/` - Upload receipt and extract transactions

### Analysis

- `GET /api/analysis/` - Get financial analysis for a month/year

### PDF Export

- `GET /api/transactions/pdf/download/` - Download transactions as PDF

### Recommendations

- `POST /api/recommendations/` - Get mutual fund recommendations
- `POST /api/mutual-funds/recommend/` - Get basic fund recommendations

### Portfolio

- `GET /api/portfolio/` - Get portfolio entries
- `POST /api/portfolio/` - Add portfolio entry
- `POST /api/portfolio/optimize/` - Optimize portfolio

### SIP & Tax Planning

- `POST /api/sip/recommend/` - Get SIP recommendations
- `POST /api/capital-gains/` - Calculate capital gains

## Service Layer Architecture

### Frontend Services

All API calls are centralized in `/frontend/src/services/`:

- **authService.js** - Authentication
- **transactionService.js** - Transaction operations
- **aiService.js** - AI recommendations and analysis
- **portfolioService.js** - Portfolio management
- **recommendationService.js** - Mutual fund recommendations
- **analyticsService.js** - Financial analytics
- **taxPlanningService.js** - Tax planning calculations

### Unified API Access

Use `/frontend/src/api.js` for centralized imports:

```javascript
import {
  createTransaction,
  getTransactions,
  deleteTransaction,
  getFinancialInsights,
  getSipRecommendations,
  // ... all other services
} from "../api";
```

## Pages & Features

### Implemented Pages

1. **HomePage.jsx** - Dashboard with real-time data
   - Recent transactions
   - Financial insights
   - Spending charts
   - Receipt scanner

2. **TransactionsPage.jsx** - Transaction management
   - List all transactions
   - Filter by category, date, amount
   - Search transactions
   - Export to PDF

3. **AddTransactionsPage.jsx** - Add transactions
   - Manual entry
   - Batch entry
   - Receipt scanning (OCR)

4. **AnalysisPage.jsx** - Financial analysis
   - Monthly/yearly analysis
   - AI-powered insights
   - Spending patterns

5. **SIPPlanner.jsx** - SIP recommendations
   - Profile-based recommendations
   - AI reasoning
   - Fund suggestions

6. **TaxPlanning.jsx** - Tax planning tools
   - Capital gains calculator
   - Tax analysis
   - Recommendations

7. **LoginPage.jsx** - User authentication
8. **SignupPage.jsx** - User registration

## Testing the Integration

### 1. Test Backend APIs using cURL

```bash
# Register user
curl -X POST http://127.0.0.1:8000/auth/users/ \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"testpass123"}'

# Login
curl -X POST http://127.0.0.1:8000/auth/jwt/create/ \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"testpass123"}'

# Get transactions (replace TOKEN with actual access token)
curl -X GET http://127.0.0.1:8000/api/transactions/ \
  -H "Authorization: Bearer TOKEN"
```

### 2. Test Frontend Integration

1. Open http://localhost:5173
2. Sign up / Login
3. Navigate through pages:
   - Dashboard (HomePage)
   - Transactions (TransactionsPage)
   - Add Transactions (AddTransactionsPage)
   - Analysis (AnalysisPage)
   - SIP Planner (SIPPlanner)
   - Tax Planning (TaxPlanning)

### 3. Common Issues & Solutions

**CORS Error:**

- Backend CORS settings in `settings.py` allow localhost:5173
- Ensure frontend URL matches in CORS_ALLOWED_ORIGINS

**API URL Not Found:**

- Check VITE_API_URL in frontend `.env`
- Should be: `http://127.0.0.1:8000`

**401 Unauthorized:**

- Ensure user is logged in
- Check token in localStorage under `access_token`
- Verify JWT interceptor in apiClient.js

**Gemini API Key Error:**

- Set GEMINI_API_KEY in backend `.env`
- Required for OCR and AI features

## Deployment Checklist

- [ ] Backend DEBUG=False in production
- [ ] Frontend VITE_API_URL set to production backend URL
- [ ] CORS_ALLOWED_ORIGINS updated with production domain
- [ ] SECRET_KEY changed for production
- [ ] Database migrations run
- [ ] Static files collected
- [ ] GEMINI_API_KEY configured
- [ ] Environment variables secured

## Development Commands

### Backend

```bash
# Run migrations
python manage.py migrate

# Create migrations
python manage.py makemigrations

# Admin panel
http://127.0.0.1:8000/admin/

# Run tests
python manage.py test
```

### Frontend

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Support & Documentation

- Django REST Framework: https://www.django-rest-framework.org/
- React: https://react.dev/
- Vite: https://vitejs.dev/
- Tailwind CSS: https://tailwindcss.com/

## Summary

All backend APIs are now properly connected to the frontend with:

- ✅ Centralized service layer
- ✅ Proper error handling
- ✅ Loading states
- ✅ Authentication/Authorization
- ✅ Complete UI pages for all features
- ✅ Tax planning implementation
- ✅ SIP planner integration
- ✅ Dashboard with real data
