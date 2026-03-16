#!/usr/bin/env bash
set -e
echo "Start backend and frontend in separate terminals."
echo "Backend: cd backend && uvicorn app.main:app --reload"
echo "Frontend: cd frontend && npm install && npm run dev"
