# Maaddii – Food Delivery Platform

**Maaddii** is a multi-platform food ordering and delivery management system designed to connect customers, restaurants, delivery drivers, and administrators through one integrated platform.

The project provides a centralized backend API and dedicated applications for each user role, supporting the complete food ordering and delivery workflow.

## Project Overview

Maaddii aims to simplify food ordering, restaurant operations, and delivery management through modern web and mobile applications.

### Main Applications

| Application | Description | Technology |
|---|---|---|
| Customer App | Allows customers to explore restaurants, browse menus, place orders, and manage their orders. | React Native / Expo |
| Driver App | Provides delivery drivers with tools to manage assigned deliveries and order status. | React Native / Expo |
| Admin Dashboard | Provides administrators with centralized platform management and monitoring. | React / Vite |
| Restaurant Dashboard | Enables restaurants to manage their operations, menus, and incoming orders. | React / Vite |
| Backend API | Handles authentication, business logic, data management, and communication between applications. | Laravel / PHP |

## Project Architecture

The project follows a monorepo architecture, keeping the applications and backend in one repository.

```text
maaddii/
├── api/
│   ├── app/
│   ├── bootstrap/
│   ├── config/
│   ├── database/
│   ├── routes/
│   ├── tests/
│   ├── Dockerfile
│   └── ...
│
├── apps/
│   ├── admin-pwa/
│   ├── customer-app/
│   ├── driver-app/
│   └── restaurant-pwa/
│
├── docker-compose.yml
└── README.md
```

## Core Features

### Customer Application
- Customer registration and authentication.
- Restaurant discovery and browsing.
- Food menu browsing.
- Shopping cart management.
- Order placement and order tracking.
- Customer profile management.

### Driver Application
- Driver authentication.
- Delivery assignment management.
- Order and delivery status updates.
- Delivery workflow management.

### Restaurant Dashboard
- Restaurant account management.
- Menu and food item management.
- Incoming order management.
- Order status updates.
- Restaurant operational management.

### Admin Dashboard
- Centralized platform administration.
- User and account management.
- Restaurant management.
- Driver management.
- Order monitoring.
- Platform operational oversight.

### Backend API
- Centralized REST API.
- Authentication and authorization.
- Business logic and validation.
- Database management.
- Application integration.
- API error handling.

## Technology Stack

| Layer | Technologies |
|---|---|
| Backend | Laravel, PHP |
| Web Frontend | React, Vite |
| Mobile Applications | React Native, Expo |
| API Communication | REST API |
| Containerization | Docker, Docker Compose |
| Database | Configure according to the API environment |
| Version Control | Git, GitHub |

## Getting Started

### Prerequisites

Install the required development tools:

- Git
- PHP and Composer
- Node.js and npm
- Docker and Docker Compose
- Expo CLI / Expo-compatible development environment

### Clone the Repository

```bash
git clone https://github.com/DawitTesfaye-Developer/Maaddii.git
cd Maaddii
```

### Backend Setup

```bash
cd api

composer install

cp .env.example .env

php artisan key:generate
```

Configure the database and other environment variables in the `.env` file before running migrations.

```bash
php artisan migrate
php artisan serve
```

### Web Applications

Navigate to the relevant application:

```bash
cd apps/admin-pwa
```

Install dependencies and start the development server using the scripts defined in its `package.json`.

```bash
npm install
npm run dev
```

Repeat the process for the restaurant dashboard.

### Mobile Applications

Navigate to the customer or driver application:

```bash
cd apps/customer-app
```

Install dependencies and start Expo:

```bash
npm install
npx expo start
```

Repeat for the driver application.

### Docker

The repository includes a `docker-compose.yml` file for containerized development. Review its services and environment requirements before starting:

```bash
docker compose config
docker compose up -d --build
```

## Environment Configuration

Each application may require its own environment variables.

- Backend: API and database configuration.
- Admin PWA: Backend API URL.
- Restaurant PWA: Backend API URL.
- Customer App: Backend API URL.
- Driver App: Backend API URL.

Create local environment files from the provided example files where available. Never commit real passwords, API secrets, private keys, or production credentials.

## Development Structure

Maaddii is developed as an integrated platform. The backend provides shared services, while the web and mobile applications provide interfaces tailored to their respective users.

## Future Development

Potential areas for further development include:

- Real-time order and delivery tracking.
- Payment gateway integration.
- Push notifications.
- Interactive delivery maps.
- Restaurant analytics and reporting.
- Customer ratings and reviews.
- Advanced delivery assignment.
- Performance optimization and security improvements.

## Contribution

Contributions, improvements, and suggestions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement and test your changes.
4. Submit a pull request.

## Repository

**GitHub:** https://github.com/DawitTesfaye-Developer/Maaddii

## License

License information will be added when the project license is selected.

---

**Maaddii – Connecting Customers, Restaurants, and Delivery Drivers.**
