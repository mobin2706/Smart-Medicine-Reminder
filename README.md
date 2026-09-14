# MediCare — Smart Medicine Reminder

**MediCare** is a comprehensive, production-ready medication management platform designed to help patients stay on track with their health while enabling caregivers to monitor their loved ones. Built with Next.js and modern web technologies, it provides a safe, accessible, and smart approach to medicine scheduling.

---

## 🌟 Key Features

### 👨‍⚕️ For Patients
- **Medicine Scheduling**: Add daily, weekly, or custom medicines with specific dosages, times, and instructions.
- **Smart Reminders**: Receive timely notifications for each dose. Take, snooze, or skip doses with a single tap.
- **Adherence Tracking**: View daily, weekly, and monthly adherence rates. Track your streaks and see your progress.
- **AI Medication Assistant**: A safe, built-in AI assistant that helps you navigate the app, check your schedule, and summarize your adherence (does *not* provide medical diagnoses or prescriptions).

### 🤝 For Caregivers
- **Patient Monitoring**: Connect with family members or patients to monitor their medication adherence remotely.
- **Missed Dose Alerts**: Receive immediate notifications if a patient misses a critical dose, allowing for timely intervention.
- **Read-Only Safety**: Caregivers can view schedules and acknowledge alerts but cannot accidentally modify a patient's medication data.

### 🛡️ For Administrators
- **Promotion Management**: Manage sponsored or featured healthcare content shown to patients in a safe, unobtrusive way.
- **Platform Analytics**: Monitor overall platform health, user registrations, and system usage.

---

## 🛠️ Technology Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Database**: PostgreSQL
- **ORM**: [Prisma](https://www.prisma.io/)
- **Authentication**: [Auth.js](https://authjs.dev/) (NextAuth)
- **Charts**: [Recharts](https://recharts.org/)
- **AI Integration**: Google Gemini API

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18.x or later
- PostgreSQL database (local or cloud-hosted like Neon, Supabase, etc.)
- Google Gemini API Key (for the AI Assistant)

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/Smart-Medicine-Reminder.git
cd "Smart Medicine Reminder/medicare"
```

### 2. Install dependencies

```bash
npm install
```

### 3. Environment Variables

Copy the example environment file and fill in your credentials:

```bash
cp .env.example .env
```

Update your `.env` file:
- `DATABASE_URL`: Your PostgreSQL connection string.
- `AUTH_SECRET`: Generate a secret using `npx auth secret`.
- `CRON_SECRET`: Generate a random string for securing your cron endpoints.
- `GEMINI_API_KEY`: Your Google AI Studio API key.

### 4. Database Setup

Push the schema to your database and generate the Prisma client:

```bash
npm run db:push
npm run db:generate
```

(Optional) Seed the database with sample data:
```bash
npm run db:seed
```

### 5. Run the Application

Start the development server:

```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000).

---

## 📂 Project Structure

```
src/
├── app/                  # Next.js App Router pages and API endpoints
│   ├── (auth)/           # Login and Signup pages
│   ├── (dashboard)/      # Admin, Caregiver, and Patient dashboards
│   └── api/              # Backend API endpoints
├── components/           # Reusable React components
│   ├── analytics/        # Charts and progress indicators
│   ├── caregiver/        # Caregiver UI elements
│   ├── layout/           # Shared layout components (Header, Sidebar)
│   ├── medicine/         # Medicine cards, forms, and dialogs
│   ├── promotions/       # Admin promotion management UI
│   └── shared/           # Common UI elements (Empty States, Loaders)
└── lib/                  # Utilities, Prisma client, and Auth configuration
prisma/
├── schema.prisma         # Database schema definition
└── seed.ts               # Database seeding script
```

---

## 🔒 Security & Privacy

- **Role-Based Access Control**: Strict segregation between `PATIENT`, `CAREGIVER`, and `ADMIN` roles.
- **Data Isolation**: Patients can only access their own data. Caregivers can only view data of patients who have explicitly accepted their connection request.
- **AI Safety Boundaries**: The AI Assistant is hard-coded with system prompts that prevent it from providing medical diagnoses, suggesting treatments, or changing dosages. It only answers questions based on the structured data provided by the app.

---

## 📜 License

This project is licensed under the MIT License.

---

*Disclaimer: MediCare is a medication organization and reminder platform. It does not replace professional medical advice, diagnosis, or treatment. Always consult your doctor or pharmacist.*
