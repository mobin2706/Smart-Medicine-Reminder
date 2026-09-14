<div align="center">
  
  # 💊 MediCare — Smart Medicine Reminder

  <p align="center">
    <strong>Never Miss a Dose Again</strong>
  </p>

  <p align="center">
    A comprehensive, production-ready medication management platform designed to help patients stay on track with their health while enabling caregivers to monitor their loved ones.
  </p>

  <p align="center">
    <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16.3-black?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js" /></a>
    <a href="https://www.typescriptlang.org/"><img src="https://imgshields.io/badge/TypeScript-5.x-blue?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" /></a>
    <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" /></a>
    <a href="https://www.prisma.io/"><img src="https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma" /></a>
  </p>

</div>

---

## 📋 Table of Contents
- [✨ Key Features](#-key-features)
- [🏗️ Architecture & Tech Stack](#-architecture--tech-stack)
- [🚀 Quick Start](#-quick-start)
- [📂 Project Structure](#-project-structure)
- [🔒 Security & Privacy](#-security--privacy)
- [⚠️ Medical Disclaimer](#-medical-disclaimer)

---

## ✨ Key Features

### 👨‍⚕️ For Patients (Primary Users)
| Feature | Description |
|---------|-------------|
| **Medicine Scheduling** | Add daily, weekly, or custom medicines with specific dosages, times, and detailed instructions. |
| **Smart Reminders** | Receive timely notifications for each dose. Take, snooze, or skip doses with a single tap. |
| **Adherence Tracking** | View daily, weekly, and monthly adherence rates. Track your streaks and see your progress through interactive charts. |
| **AI Medication Assistant** | A safe, built-in AI assistant powered by Google Gemini that helps navigate the app, check schedules, and summarize adherence. |

### 🤝 For Caregivers
| Feature | Description |
|---------|-------------|
| **Patient Monitoring** | Connect with family members or patients to monitor their medication adherence remotely. |
| **Missed Dose Alerts** | Receive immediate notifications if a patient misses a critical dose, allowing for timely intervention. |
| **Read-Only Safety** | Caregivers can view schedules and acknowledge alerts but cannot accidentally modify a patient's medication data. |

### 🛡️ For Administrators
| Feature | Description |
|---------|-------------|
| **Promotion Management** | Manage sponsored or featured healthcare content shown to patients in a safe, unobtrusive way. |
| **Platform Analytics** | Monitor overall platform health, user registrations, and system usage. |

---

## 🏗️ Architecture & Tech Stack

MediCare is built on a modern, full-stack React architecture ensuring high performance, accessibility, and excellent developer experience.

- **Framework**: [Next.js](https://nextjs.org/) (App Router paradigm)
- **Language**: [TypeScript](https://www.typescriptlang.org/) (Strict mode enabled)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Database**: PostgreSQL
- **ORM**: [Prisma](https://www.prisma.io/)
- **Authentication**: [Auth.js](https://authjs.dev/) (NextAuth v5 Beta)
- **Charts & Data Viz**: [Recharts](https://recharts.org/)
- **AI Integration**: Google Gemini API via server-side secure fetching
- **Icons**: [Lucide React](https://lucide.dev/)

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18.x or later
- PostgreSQL database (local or cloud-hosted)
- Google Gemini API Key

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/Smart-Medicine-Reminder.git
cd "Smart Medicine Reminder/medicare"
```

### 2. Install dependencies

```bash
npm install
```

### 3. Setup Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Update `.env` with your secure credentials:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/medicare?schema=public"
AUTH_SECRET="your-generated-auth-secret" # Generate with: npx auth secret
CRON_SECRET="your-secure-cron-secret"
GEMINI_API_KEY="your-gemini-api-key"
```

### 4. Database Initialization

Push the schema to your database and generate the Prisma client:

```bash
npm run db:push
npm run db:generate
```

*(Optional)* Seed the database with sample data, roles, and promotions:
```bash
npm run db:seed
```

### 5. Run the Application

Start the development server:

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📂 Project Structure

```text
src/
├── app/                  # Next.js App Router (Pages, Layouts, API endpoints)
│   ├── (auth)/           # Authentication flows (Login, Signup)
│   ├── (dashboard)/      # Isolated role-based dashboards (Admin, Caregiver, Patient)
│   └── api/              # Secure backend REST/Next.js API endpoints
├── components/           # Reusable UI components
│   ├── analytics/        # Charts and adherence progress indicators
│   ├── caregiver/        # Caregiver connection and alert UI
│   ├── layout/           # Shared layouts (Navigation, Sidebars, Headers)
│   ├── medicine/         # Medicine cards, logging forms, and scheduling dialogs
│   ├── promotions/       # Admin promotion management interface
│   └── shared/           # Common elements (Empty States, Loaders, Buttons)
└── lib/                  # Core logic, Utilities, AI context builders, Prisma client
prisma/
├── schema.prisma         # Database schema definition
└── seed.ts               # Database bootstrapping script
```

---

## 🔒 Security & Privacy

MediCare takes medical data privacy seriously through strict architectural boundaries:

1. **Role-Based Access Control (RBAC)**: Strict API and UI segregation between `PATIENT`, `CAREGIVER`, and `ADMIN` roles.
2. **Data Isolation**: Patients can only access their own data. Caregivers can only view data of patients who have explicitly accepted their connection request.
3. **AI Safety Boundaries**: The AI Assistant is hard-coded with system prompts that prevent it from providing medical diagnoses, suggesting treatments, or changing dosages. It only interacts with the safe, structured data context provided by the server. No direct database modifications are permitted via AI.

---

## 📝 License

This project is open-source and available under the MIT License.

---

## ⚠️ Medical Disclaimer

> **IMPORTANT:** MediCare is a medication organization and reminder platform. It does not replace professional medical advice, diagnosis, or treatment. Always consult your doctor, pharmacist, or healthcare provider regarding your medication schedule and health conditions.
