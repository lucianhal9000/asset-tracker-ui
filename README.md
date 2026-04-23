# LIOCICHLA — Asset Intelligence Platform

A full-stack, production-grade asset tracking platform built with Django and Next.js. Supports real-time location tracking, WebSocket live updates, role-based access control, and an interactive map interface.

**Live Demo:** [asset-tracker-l1mqftjm8-lucianhal9000s-projects.vercel.app](https://asset-tracker-l1mqftjm8-lucianhal9000s-projects.vercel.app)

---

## Features

- **Real-time updates** via WebSocket (Django Channels + Daphne)
- **Interactive map** with live asset locations (Leaflet.js, CartoDB dark tiles)
- **JWT authentication** with access/refresh token flow
- **OAuth2 support** via django-oauth-toolkit
- **Role-based access control** — Admin (full CRUD) and Viewer (read-only)
- **Asset management** — Create, read, update, delete assets with type and status tracking
- **Telemetry ingestion** — Hardware/device pings update asset location in real time
- **Audit logging** — Every create/update/delete action is logged with user and timestamp
- **User registration** — Self-service account creation
- **Skeleton loading states** and smooth animations throughout

---

## Tech Stack

### Backend
| Technology | Purpose |
|---|---|
| Django 6 | Web framework |
| Django REST Framework | REST API |
| Django Channels + Daphne | WebSocket / ASGI server |
| PostgreSQL | Primary database |
| djangorestframework-simplejwt | JWT authentication |
| django-oauth-toolkit | OAuth2 |
| python-decouple | Environment variable management |

### Frontend
| Technology | Purpose |
|---|---|
| Next.js 14 (App Router) | React framework |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| Framer Motion | Animations |
| Leaflet.js + react-leaflet | Interactive maps |
| Recharts | Data visualization |
| Lucide React | Icons |
| Axios | HTTP client |

### Infrastructure
| Service | Purpose |
|---|---|
| Railway | Backend + PostgreSQL hosting |
| Vercel | Frontend hosting |
| GitHub | Version control |

---

## Architecture

```
┌─────────────────────────────────┐
│         Next.js Frontend         │
│         (Vercel)                 │
│                                  │
│  Login → Dashboard → Assets → Map│
└──────────────┬──────────────────┘
               │ REST API + WebSocket
               ▼
┌─────────────────────────────────┐
│         Django Backend           │
│         (Railway)                │
│                                  │
│  DRF ViewSets + Channels Consumer│
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│         PostgreSQL               │
│         (Railway)                │
│                                  │
│  Assets, Locations, AuditLogs   │
└─────────────────────────────────┘
```

---

## API Endpoints

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/token/` | Obtain JWT token pair | Public |
| POST | `/api/token/refresh/` | Refresh access token | Public |
| POST | `/api/register/` | Create new user account | Public |
| GET | `/api/assets/` | List all assets | Required |
| POST | `/api/assets/` | Create new asset | Admin only |
| GET | `/api/assets/{id}/` | Get asset detail | Required |
| PATCH | `/api/assets/{id}/` | Update asset | Admin only |
| DELETE | `/api/assets/{id}/` | Delete asset | Admin only |
| GET | `/api/assets/stats/` | Get asset counts + role | Required |
| GET | `/api/locations/` | List locations | Required |
| POST | `/api/telemetry/` | Ingest device ping | Admin only |
| WS | `ws://host/ws/assets/` | Real-time asset stream | Required |

---

## Local Development

### Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL 16+

### Backend Setup

```bash
# Clone and enter backend
git clone https://github.com/lucianhal9000/asset-tracker-backend
cd asset-tracker-backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
source venv/bin/activate     # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env
# Fill in your PostgreSQL credentials

# Run migrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Start server
python -m daphne -p 8000 core.asgi:application
```

### Frontend Setup

```bash
# Clone and enter frontend
git clone https://github.com/lucianhal9000/asset-tracker-ui
cd asset-tracker-ui

# Install dependencies
npm install

# Create environment file
echo "NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api" > .env.local

# Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Environment Variables

### Backend `.env`
```
SECRET_KEY=your-secret-key
DEBUG=True
DB_NAME=asset_tracker
DB_USER=tracker_user
DB_PASSWORD=yourpassword
DB_HOST=localhost
DB_PORT=5432
```

### Frontend `.env.local`
```
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

---

## User Roles

| Role | Create | Edit | Delete | View |
|---|---|---|---|---|
| Admin (`is_staff=True`) | ✓ | ✓ | ✓ | ✓ |
| Viewer (`is_staff=False`) | ✗ | ✗ | ✗ | ✓ |

To promote a user to Admin:
```bash
python manage.py shell
>>> from django.contrib.auth import get_user_model
>>> User = get_user_model()
>>> u = User.objects.get(username='username')
>>> u.is_staff = True
>>> u.save()
```

---

## Project Structure

```
asset-tracker-backend/
├── core/               # Django project settings, URLs, ASGI config
├── assets/             # Asset, Location, AuditLog models, views, serializers
│   ├── consumers.py    # WebSocket consumer
│   ├── routing.py      # WebSocket URL routing
│   └── views.py        # DRF ViewSets + role-based permissions
├── accounts/           # User registration
├── Procfile            # Railway start command
└── requirements.txt

asset-tracker-ui/
├── app/
│   ├── dashboard/      # Stats, chart, map, recent assets
│   ├── assets/         # Asset table, edit drawer, add modal
│   ├── map/            # Full-screen Leaflet map
│   ├── login/          # JWT login page
│   └── register/       # User registration page
├── hooks/
│   └── useAssetSocket.ts  # WebSocket hook for real-time updates
└── lib/
    └── api.ts          # Axios instance + typed API functions
```

---

## Deployment

The app is deployed on:
- **Frontend**: Vercel (auto-deploys on push to `main`)
- **Backend**: Railway (auto-deploys on push to `main`)
- **Database**: PostgreSQL managed by Railway

---

## Author

**Sai Likhith Eraveni**
B.Tech Electronics and Communication Engineering
IIIT Sri City, Andhra Pradesh, India

GitHub: [@lucianhal9000](https://github.com/lucianhal9000)
