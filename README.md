# 🌊 Wave Backend — Enterprise On-Demand Multi-Sided Service Platform

[![Node.js](https://img.shields.io/badge/Node.js-v18%20--%20v25-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.21.2-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%20%2F%20Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Socket.io](https://img.shields.io/badge/Socket.io-Realtime%20Engine-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)
[![AWS S3](https://img.shields.io/badge/AWS-S3%20SDK%20v3-FF9900?style=for-the-badge&logo=amazon-aws&logoColor=white)](https://aws.amazon.com/s3/)
[![Razorpay](https://img.shields.io/badge/Payments-Razorpay%20%7C%20PayU%20%7C%20PhonePe-02042B?style=for-the-badge&logo=google-pay&logoColor=white)](https://razorpay.com/)

A distributed, production-grade on-demand service marketplace backend engineered to handle high-concurrency booking lifecycles, real-time partner dispatching, bidirectional peer-to-peer communication, multi-gateway financial reconciliation, and automated invoicing.

---

## 📌 Table of Contents
- [Architectural Highlights](#-architectural-highlights)
- [System Architecture (High-Level Design - HLD)](#-system-architecture-high-level-design---hld)
  - [Component Architecture Diagram](#component-architecture-diagram)
  - [Real-Time Event & Notification Pipeline](#real-time-event--notification-pipeline)
  - [Security & Access Control Architecture](#security--access-control-architecture)
- [Detailed Module Design (Low-Level Design - LLD)](#-detailed-module-design-low-level-design---lld)
  - [Entity-Relationship Diagram (ERD)](#entity-relationship-diagram-erd)
  - [Booking State Machine](#booking-state-machine)
  - [Payment & Order Fulfillment Sequence](#payment--order-fulfillment-sequence)
  - [Modular Codebase Structure](#modular-codebase-structure)
- [Third-Party Integrations](#-third-party-integrations)
- [API Gateway & Endpoints Specification](#-api-gateway--endpoints-specification)
- [Environment Configuration](#-environment-configuration)
- [Local Development & Deployment Guide](#-local-development--deployment-guide)
- [Resume / Portfolio Impact Bullets](#-resume--portfolio-impact-bullets)

---

## ⚡ Architectural Highlights

* **Multi-Tenant Role-Based Access Control (RBAC)**: Enforces distinct authorization pipelines for **Customers**, **Service Partners**, and **Super Admins** across 40+ endpoints with stateless JWT authentication.
* **Low-Latency Event-Driven Messaging**: Integrated **Socket.io** server with authenticated handshake middleware, managing isolated connection pools for instant in-app messaging, real-time image sharing, and coordinate tracking.
* **Resilient Multi-Gateway Payment Engine**: Fail-safe integration with **Razorpay** (HMAC-SHA256 signature verification), **PayU** (hash verification), and **PhonePe**, maintaining an idempotent double-entry transaction ledger.
* **Geospatial Dispatch & Distance Estimation**: Integrated **Google Maps Distance Matrix API** for real-time pickup-dropoff calculations, travel fare dynamic pricing, and nearest available partner assignment.
* **Asynchronous Document & Media Pipeline**: **AWS S3 SDK v3** & **Cloudinary** for image transformations, alongside a stream-based background PDF rendering engine (**PDFKit**) for tax-compliant invoicing dispatched via **Nodemailer**.
* **Observability & Telemetry**: Native server-side tracking using the **Google Analytics 4 (GA4) Beta Data Client** for business metric aggregations and in-memory caching (**Node-Cache**) for high-read catalog endpoints.

---

## 🏛️ System Architecture (High-Level Design - HLD)

### Component Architecture Diagram

```mermaid
flowchart TD
    subgraph Clients["Client Layer"]
        C_APP["Customer Mobile App / Web"]
        P_APP["Partner Mobile App / Web"]
        A_DASH["Admin Web Console"]
    end

    subgraph Gateway["API Gateway & Security Layer"]
        HELMET["Helmet HTTP Hardening"]
        CORS["CORS Policy Engine"]
        BODY["Express Parser (Limit 5MB)"]
        JWT_M["JWT Role Guards: UserAuth | PartnerAuth | AdminAuth"]
    end

    subgraph Core["Core Application Server (Node.js / Express)"]
        AUTH_SVC["Auth & OTP Engine (RapidSMS)"]
        CAT_SVC["4-Tier Catalog Engine (Cat/SubCat/Svc/SubSvc)"]
        BOOK_SVC["Booking & Dispatch Lifecycle Engine"]
        WALLET_SVC["Wallet, Referral & Commission Ledger"]
        PAY_SVC["Payment Aggregator (Razorpay / PayU / PhonePe)"]
        GEO_SVC["Geospatial & Distance Matrix Engine"]
        INV_SVC["Stream PDF Invoice Generator (PDFKit)"]
        NOTIF_SVC["Push & Email Dispatcher (FCM / Nodemailer)"]
    end

    subgraph RealTime["Real-Time Gateway (Socket.io)"]
        WS_AUTH["Handshake JWT Validation"]
        WS_ROOMS["Booking Chat Rooms & Image Broadcast"]
        WS_LOC["Live Partner Coordinate Tracking"]
    end

    subgraph Storage["Data & Storage Layer"]
        MONGO[("MongoDB Atlas (Replica Set)\n- Geospatial 2dsphere\n- Compound Indexes")]
        CACHE[("Node-Cache (In-Memory)\nAnalytics & Catalog Cache")]
        S3[("AWS S3 Bucket\nKYC Docs, Assets, Invoices")]
        CLOUDINARY[("Cloudinary CDN\nOptimized Image Storage")]
    end

    subgraph External["External Services & APIs"]
        EXT_MAPS["Google Maps API"]
        EXT_FCM["Firebase Cloud Messaging"]
        EXT_SMS["RapidSMS Gateway"]
        EXT_MAIL["SMTP / Gmail Relay"]
        EXT_GA4["Google Analytics 4 (GA4)"]
        EXT_PG["Razorpay / PayU / PhonePe"]
    end

    Clients --> Gateway
    Gateway --> Core
    Clients <--> RealTime

    Core --> MONGO
    Core --> CACHE
    Core --> S3
    Core --> CLOUDINARY

    Core --> EXT_MAPS
    Core --> EXT_SMS
    Core --> EXT_MAIL
    Core --> EXT_GA4
    Core --> EXT_PG

    RealTime --> EXT_FCM
    RealTime --> MONGO
```

### Real-Time Event & Notification Pipeline

1. **Authentication Handshake**: Clients connect to WebSocket gateway passing JWT bearer tokens; `SocketService` validates tokens and stores active sockets in dedicated Maps (`userSockets`, `partnerSockets`).
2. **In-App Messaging & Media**: During active bookings, messages and media uploaded via `/upload-image` are piped through AWS S3 / local buffers, stored in the Booking document, and broadcasted via `receive message` event to the booking channel.
3. **FCM Fallback Push**: If the recipient is disconnected from the WebSocket pool, the server triggers an asynchronous push notification through the Firebase Cloud Messaging Admin SDK.

### Security & Access Control Architecture

* **Stateless Token Authentication**: HS256-signed JSON Web Tokens partitioned by subject role (`user`, `partner`, `admin`).
* **Route Isolation**:
  * `/api/user/*` strictly guarded by `userAuth.js`.
  * `/api/partner/*` guarded by `partnerAuth.js`.
  * `/api/admin/*` guarded by `adminAuth.js` verifying role permissions (`super_admin` vs scoped roles).
* **Payload Protection**: Strict 5MB request body size limits, CORS domain restrictions, and DNS-level overrides (`8.8.8.8`, `1.1.1.1`) ensuring high-availability SRV resolution for MongoDB Atlas.

---

## 🔬 Detailed Module Design (Low-Level Design - LLD)

### Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USER ||--o{ BOOKING : places
    USER ||--o{ REVIEW : writes
    USER ||--o{ WALLET : owns
    USER ||--o{ CART : has

    PARTNER ||--o{ BOOKING : accepts
    PARTNER ||--o{ PARTNER_SERVICE : offers
    PARTNER ||--o{ PARTNER_WALLET : maintains
    PARTNER ||--o{ REVIEW : receives

    BOOKING ||--|{ BOOKING_CHAT : contains
    BOOKING ||--o| TRANSACTION : settles
    BOOKING }|--|| SERVICE : includes

    SERVICE_CATEGORY ||--|{ SUB_CATEGORY : categorizes
    SUB_CATEGORY ||--|{ SERVICE : contains
    SERVICE ||--|{ SUB_SERVICE : breaks_down

    USER {
        ObjectId _id PK
        string name
        string phone UK
        string email
        string referralCode UK
        string fcmToken
        Array addresses
        date createdAt
    }

    PARTNER {
        ObjectId _id PK
        string name
        string phone UK
        string email
        string kycStatus
        point location "2dsphere [lng, lat]"
        boolean isAvailable
        number ratingAverage
        Array documents
    }

    BOOKING {
        ObjectId _id PK
        string bookingId UK
        ObjectId user FK
        ObjectId partner FK
        string status "requested|accepted|in-progress|completed|cancelled"
        number totalAmount
        object pickupLocation
        object dropoffLocation
        Array chat
        date scheduledDate
    }

    TRANSACTION {
        ObjectId _id PK
        ObjectId bookingId FK
        string transactionType "credit|debit"
        string paymentGateway "razorpay|payu|phonepe"
        string gatewayOrderId
        string paymentStatus
        number amount
    }

    SERVICE {
        ObjectId _id PK
        string title
        number basePrice
        ObjectId subCategory FK
        boolean isActive
    }
```

### Booking State Machine

```mermaid
stateDiagram-v2
    [*] --> Requested: User creates booking & initiates cart checkout
    Requested --> Accepted: Matched Partner accepts via WebSocket / PartnerJob API
    Requested --> Cancelled: Cancelled by user or auto-timeout
    Accepted --> InProgress: Partner arrives at location / Starts Service
    InProgress --> Completed: Service fulfilled & OTP/signature verified
    Completed --> Paid: Payment settled (Online or Cash on Delivery)
    Accepted --> Cancelled: Partner re-assigns or cancels
    InProgress --> Cancelled: Dispute raised
    Paid --> [*]
    Cancelled --> [*]
```

### Payment & Order Fulfillment Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer (App)
    participant Server as Wave Backend API
    participant PG as Payment Gateway (Razorpay/PayU)
    participant DB as MongoDB Atlas
    actor Partner as Service Partner (App)
    participant FCM as Firebase / Push

    Customer->>Server: POST /api/user/bookings (items, location, method)
    Server->>DB: Create Booking (Status: "requested")
    Server->>PG: Initialize Payment Order (Amount, Currency: INR)
    PG-->>Server: Return Order ID & Payment Key
    Server-->>Customer: Return Booking Details + Gateway Order

    Customer->>PG: Complete Transaction (Card/UPI/NetBanking)
    PG-->>Customer: Payment Response (Payment ID, Signature)

    Customer->>Server: POST /api/user/verify-payment (orderId, paymentId, signature)
    Server->>Server: Verify HMAC-SHA256 Checksum Signature
    alt Valid Signature
        Server->>DB: Update Booking (Status: "accepted", Payment: "paid")
        Server->>DB: Log Transaction Record (Double-Entry Ledger)
        Server->>FCM: Dispatch Job Notification to Nearest Partners
        Server-->>Customer: 200 OK (Booking Confirmed)
        Partner->>Server: POST /api/partner/accept-job (bookingId)
        Server->>Customer: Socket.emit("booking_accepted", partnerDetails)
    else Invalid Signature
        Server->>DB: Mark Payment Failed / Cancelled
        Server-->>Customer: 400 Bad Request (Fraud / Verification Error)
    end
```

### Modular Codebase Structure

```bash
Wave_deploy_aws/
├── config/                  # Infrastructure configurations & singletons
│   ├── calculateDistance.js # Google Maps Services client wrapper
│   ├── database.js          # MongoDB connection with custom DNS resolver
│   ├── firebase.js          # Safe-fallback Firebase Admin SDK singleton
│   ├── ga4.js               # Google Analytics 4 Beta Data Client
│   └── swagger.js           # OpenAPI 3.0 API specifications
├── controllers/             # Core business logic handlers (40+ controllers)
│   ├── adminController.js   # Admin operations & user/partner moderation
│   ├── bookingController.js # Order lifecycle, state transitions & matching
│   ├── partnerAuthController.js # Partner KYC, authentication & onboarding
│   ├── phonePay.js          # PayU / PhonePe gateway transactions
│   └── userController.js    # Customer profiles, addresses & OTP auth
├── middleware/              # Request lifecycle interceptors & filters
│   ├── adminAuth.js         # Super Admin JWT validation & permission check
│   ├── auth.js              # Generic JWT bearer authentication
│   ├── aws.js               # AWS S3 v3 storage upload & download streams
│   ├── partnerAuth.js       # Partner-specific authorization guard
│   ├── upload.js            # Multer memory storage configuration
│   └── userAuth.js           # End-user authentication guard
├── models/                  # Mongoose data schemas & domain definitions
│   ├── PartnerModel.js      # Partner schema with 2dsphere geospatial coordinates
│   ├── User.js              # Customer model with referrals and addresses
│   ├── booking.js           # Central order model with embedded chat logs
│   └── Transaction.js       # Financial audit ledger
├── routes/                  # Express route declarations mapped to REST paths
├── scripts/                 # Maintenance, data migration & seed scripts
│   └── createSuperadmin.js  # Automated super admin seed utility
├── services/                # Decoupled domain services & helpers
│   ├── emailService.js      # Nodemailer SMTP transporter & templates
│   ├── ga4Service.js        # Analytics data aggregation & event tracking
│   ├── invoiceService.js    # PDFKit-powered tax invoice generator
│   └── socketService.js     # Authenticated Socket.io connection manager
├── utils/                   # Shared utility modules
│   ├── cloudinary.js        # Cloudinary CDN helper
│   ├── payment.js           # Razorpay HMAC verification helpers
│   └── sendOTP.js           # RapidSMS HTTP client integration
├── .env.example             # Master template for environment variables
├── package.json             # NPM dependencies, scripts and metadata
└── server.js                # App entrypoint, HTTP server & Socket.io binding
```

---

## 🔌 Third-Party Integrations

| Provider | Purpose | Implementation Detail |
| :--- | :--- | :--- |
| **Google Maps API** | Route & Distance Calculation | `@googlemaps/google-maps-services-js` using Distance Matrix API |
| **AWS S3** | Durable File & Asset Storage | `@aws-sdk/client-s3` (SDK v3) with stream pipelines |
| **Cloudinary** | Responsive Image Transformations | `cloudinary` v2 for partner product & profile image delivery |
| **Firebase (FCM)** | Push Notification Delivery | `firebase-admin` with service account credentials & fallback mode |
| **Razorpay** | Online Payment Processing | Node SDK with HMAC-SHA256 signature verification |
| **PayU & PhonePe** | Secondary Payment Gateways | Form-based and server-to-server checksum validation |
| **RapidSMS** | Transactional SMS & OTPs | HTTP Push API for mobile verification codes |
| **Google Analytics 4** | Platform Telemetry & Analytics | `@google-analytics/data` (GA4 Data Client) |
| **Nodemailer** | Transactional Email & Invoices | SMTP relay delivering dynamic PDF invoices |

---

## 📡 API Gateway & Endpoints Specification

Complete interactive OpenAPI/Swagger documentation is available at `/api-docs` when running the server.

### Key Route Groups

* **Customer APIs (`/api/user`)**:
  * `POST /api/user/login` — Phone OTP generation & verification
  * `GET /api/user/services` — Category and service hierarchy discovery
  * `POST /api/user/cart` — Cart management & item pricing calculation
  * `POST /api/user/bookings` — Create booking & initiate payment workflow
  * `GET /api/user/bookings/:id` — Live status query & partner tracking
* **Partner APIs (`/api/partner`)**:
  * `POST /api/partner/register` — Partner profile creation & KYC file upload
  * `POST /api/partner/login` — Partner authentication & token issuance
  * `GET /api/partner/jobs` — Available broadcasts based on proximity
  * `PUT /api/partner/job-status` — Update booking state (`accepted`, `in-progress`, `completed`)
  * `GET /api/partner/wallet` — Balance audit, earnings breakdown, and withdrawal requests
* **Admin APIs (`/api/admin`)**:
  * `POST /api/admin/services` — Dynamic service catalog creation & price updates
  * `GET /api/admin/reports` — Aggregated revenue, booking count, and partner performance
  * `GET /api/admin/firebase-analytics` — Telemetry reporting & active user cohort analysis
* **Media & Utility APIs**:
  * `POST /upload-image` — Multer-stream image upload with Socket broadcast

---

## ⚙️ Environment Configuration

Copy the provided `.env.example` to create your active `.env`:

```bash
cp .env.example .env
```

Key environment parameters:

```env
PORT=5001
NODE_ENV=development
BASE_URL=http://localhost:5001

# Database
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/wave?retryWrites=true&w=majority

# Security
JWT_SECRET=your_super_secret_jwt_key_here

# AWS S3 Storage
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=ap-south-1
AWS_S3_BUCKET_NAME=your_bucket_name

# Payments
RAZORPAY_KEY_ID=rzp_test_xxxx
RAZORPAY_KEY_SECRET=your_razorpay_secret

# Geolocation & Maps
GOOGLE_MAPS_API_KEY=AIzaSy...
```

---

## 🚀 Local Development & Deployment Guide

### Prerequisites
* **Node.js**: v18.x, v20.x, or v22+
* **MongoDB**: Local MongoDB instance or MongoDB Atlas cluster connection string
* **npm**: v8.0+

### Installation & Execution

```bash
# 1. Clone repository
git clone https://github.com/Sanskar1264/wave-.git
cd wave-

# 2. Install dependencies
npm install

# 3. Create Super Admin (Optional seed step)
npm run create-super-admin

# 4. Start Development Server (with nodemon hot-reload)
npm run dev

# 5. Access Interactive Swagger Docs
open http://localhost:5001/api-docs
```

---

## 💼 Resume / Portfolio Impact Bullets

Use these tailored bullet points highlighting your work on this backend:

* **Engineered a scalable multi-sided service marketplace backend** using **Node.js, Express, and MongoDB**, orchestrating 40+ modular RESTful endpoints serving customers, service partners, and administrators.
* **Implemented real-time bidirectional communication** leveraging **Socket.io and Firebase Cloud Messaging (FCM)**, enabling low-latency peer-to-peer chat, image streaming, and live partner location tracking during active bookings.
* **Designed a resilient multi-gateway payment architecture** integrating **Razorpay, PayU, and PhonePe** with cryptographic HMAC-SHA256 signature verification and double-entry transaction ledgers, ensuring 100% payment idempotency.
* **Optimized dispatch logistics using Google Maps Distance Matrix API**, developing algorithmic proximity matching and dynamic travel fare calculations between customers and mobile service partners.
* **Architected an automated document & asset pipeline** utilizing **AWS S3 SDK v3, Cloudinary CDN, and PDFKit**, automating tax invoice generation and asynchronous email delivery via Nodemailer.
* **Hardened application security** by configuring stateless JWT authentication with role-based route guards (RBAC), Helmet security headers, payload rate limits, and SRV-level DNS resolution resilience.

---

## 📜 License
Distributed under the ISC License. Designed and authored independently by **Sanskar Singh**.
