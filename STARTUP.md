# Traits Collector App - Local Development Guide

## Prerequisites
*   Node.js & npm
*   Python 3.10+
*   Virtual environment (recommended)

## 🚀 Quick Start

### 1. Backend Setup
The backend **MUST** run on port `8080` for the frontend proxy to work correctly.

```bash
# Activate virtual environment
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the server on port 8080
PORT=8080 python main.py
```

### 2. Frontend Setup
Open a new terminal window:

```bash
cd frontend

# Install dependencies
npm install

# Start React Dev Server
npm start
```
The app will open at `http://localhost:3000` (or `5001`).

## ⚠️ Important Note on Ports
*   **Frontend Proxy**: configured in `package.json` to forward API requests to `http://127.0.0.1:8080`.
*   **Backend Default**: `main.py` defaults to port 5000 if no env var is set.
*   **Resolution**: Always use `PORT=8080` when starting the backend locally.
## Test
