# BugSage AI — Production Deployment Guide

This guide covers containerized deployment with Docker & Docker Compose, bare-metal local hosting, and cloud deployment on MongoDB Atlas and enterprise server environments.

---

## 1. Quick Start with Docker Compose

BugSage AI provides a multi-container Docker Compose configuration defining:
- `mongodb`: MongoDB 6.0 database container with persistent volume.
- `backend`: FastAPI Python 3.11 container with CPU-optimized PyTorch and preloaded ML models.
- `frontend`: High-performance Nginx Alpine container serving the optimized React 19 SPA.

### Step 1: Configure Environment Variables
Copy `.env.example` to `.env`:
```powershell
cp .env.example .env
```
Ensure `SECRET_KEY` is set to a secure 32+ character random secret.

### Step 2: Build and Start Containers
```powershell
docker compose up --build -d
```

### Step 3: Verify Container Health
```powershell
docker compose ps
docker compose logs -f backend
```

Access the application:
- **Frontend UI:** `http://localhost:3000`
- **FastAPI Documentation:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/api/admin/health`

---

## 2. Bare-Metal Local Deployment (Windows / Linux)

### Prerequisites
- Python 3.10+ (Tested on Python 3.11 and Python 3.14)
- Node.js 18+ (Tested on Node.js v22)
- Optional: MongoDB 6.0+ (If omitted, automatic embedded in-memory fallback is active)

### Backend Setup (PowerShell)
```powershell
# 1. Install dependencies
pip install -r backend/requirements.txt
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu

# 2. Run backend with Uvicorn
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Frontend Setup (PowerShell)
```powershell
cd frontend

# 1. Install dependencies
npm.cmd install

# 2. Start development server
npm.cmd run dev
```
Open your browser at `http://localhost:5173`.

---

## 3. MongoDB Atlas Cloud Integration

To connect BugSage AI to a managed MongoDB Atlas cluster:
1. In the MongoDB Atlas dashboard, create a cluster and obtain your connection string:
   ```
   mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/bugsage?retryWrites=true&w=majority
   ```
2. Update `.env` or set the environment variable:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/bugsage?retryWrites=true&w=majority
   DATABASE_NAME=bugsage
   ```
3. Restart the backend service. The application will detect the Atlas connection string and create compound indexes automatically:
   - `bugs`: `{"id": 1}`, `{"status": 1}`, `{"severity": 1}`, `{"title": "text"}`
   - `users`: `{"email": 1}`
   - `feedback`: `{"bug_id": 1}`

---

## 4. Production Security Hardening Checklist
- [x] **CORS Whitelist:** Configured via `CORS_ORIGINS` in `.env` (avoid `*` in production).
- [x] **JWT Secret:** Generate a strong random key via `openssl rand -hex 32`.
- [x] **Password Salt:** All passwords are salted with a system key and hashed with SHA-256.
- [x] **Safe Model Inference:** Input text is sanitized and bounded to max 2,000 characters before embedding extraction to prevent memory-exhaustion DoS.
- [x] **Isolated Feedback:** Production model weights are decoupled from runtime human feedback logs to prevent data-poisoning attacks.
