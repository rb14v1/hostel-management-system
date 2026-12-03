# HavenDesk — Hostel Management System

A full-stack **Hostel Management System** built with **Python (FastAPI)**, **React (Vite + Tailwind CSS)**, and **MongoDB**.

## Tech Stack
- **Backend**: Python 3.14, FastAPI, PyMongo, Pydantic v2, PyJWT, bcrypt
- **Frontend**: React 19, Vite, Tailwind CSS v4, Lucide Icons
- **Database**: MongoDB (`hostel_management`)

## Features
- **Authentication & RBAC**: JWT-based login/registration with `admin`, `warden`, and `student` roles plus one-click demo access.
- **Executive Overview**: Real-time KPIs for bed occupancy, active residents, fee collection rate, block-wise utilization bars, recent maintenance tickets, and pinned notices.
- **Rooms & Beds Management**: Grid and table views, block/status filters, amenity tags, and automatic occupancy synchronization when residents check in or out.
- **Resident Directory**: Check-in/check-out workflow, room & bed assignment with capacity validation, guardian contacts.
- **Fees & Billing**: Monthly rent ledger, one-click bulk monthly invoice generation for all active residents, and payment recording (UPI, Card, Bank Transfer, Cash).
- **Maintenance & Complaints**: Ticket submission, priority/category filtering, technician assignment, and status workflow (`Open` -> `In Progress` -> `Resolved`).
- **Visitors Log**: Gate security check-in/check-out tracking with live inside count.
- **Notice Board**: Pinned announcements, mess menu updates, and hostel rules.

## Demo Credentials
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@havendesk.edu` | `admin123` |
| **Warden** | `warden@havendesk.edu` | `warden123` |
| **Student** | `student@havendesk.edu` | `student123` |

## Running Locally

### 1. Start MongoDB
Ensure MongoDB is running locally on `mongodb://localhost:27017`.

### 2. Start the Backend (FastAPI)
```powershell
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```
API docs will be available at `http://localhost:8000/docs`.

### 3. Start the Frontend (React + Vite)
```powershell
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.
