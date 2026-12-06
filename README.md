# Employee & Organization Management System

A full-stack **Employee, Department & Project Management System** built with **Node.js**, **Express.js**, **MongoDB/Mongoose** on the backend and **React.js**, **Vite**, and **Tailwind CSS** on the frontend, featuring role-based portals for **Admin**, **Manager**, and **Employee**.

---

## Tech Stack

- **Backend:** Node.js, Express.js (`v5`), MongoDB, Mongoose (`v9`), JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **API Docs:** OpenAPI `3.0.3` (`Backend/swagger.yaml`), `swagger-ui-express`, `yamljs`
- **Frontend:** React (`v19`), Vite (`v6`), Tailwind CSS (`v4`), React Router (`v7`), Axios

---

## Project Structure

```text
Employee-Management-System/
├── .gitignore
├── README.md
├── Backend/
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   ├── projectSeed.js
│   ├── server.js
│   ├── swagger.yaml
│   └── src/
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── departmentController.js
│       │   ├── employeeController.js
│       │   └── projectController.js
│       ├── db/
│       │   └── db.js
│       ├── middlewares/
│       │   ├── authMiddleware.js
│       │   └── roleMiddleware.js
│       ├── models/
│       │   ├── Department.js
│       │   ├── Employee.js
│       │   ├── Project.js
│       │   └── User.js
│       └── routes/
│           ├── authRoutes.js
│           ├── departmentRoutes.js
│           ├── employeeRoutes.js
│           └── projectRoutes.js
└── Frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/
        │   └── axios.js
        ├── components/
        │   ├── Navbar.jsx
        │   ├── ProtectedRoute.jsx
        │   └── StatusBadge.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── AdminPortal.jsx
        │   ├── EmployeePortal.jsx
        │   ├── LoginPage.jsx
        │   ├── ManagerPortal.jsx
        │   └── RegisterPage.jsx
        ├── App.jsx
        ├── index.css
        └── main.jsx
```

---

## Backend Setup & Run

### 1. Install Backend Dependencies

```bash
cd Backend
npm install
```

### 2. Configure Backend Environment Variables

Create `Backend/.env` using `Backend/.env.example`:

```bash
cp .env.example .env
```

```env
PORT=5000
DATABASE_URL=mongodb+srv://<username>:<password>@<cluster-url>/<database-name>?retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret_key_here
CORS_ORIGIN=*
```

### 3. Seed Dummy Data

1. Seed Departments, Managers, Employees, and Users (`@nityasolutions.in`):

```bash
npm run seed
```

2. Seed sample Projects (run after `npm run seed`):

```bash
npm run seed:projects
```

### 4. Start the Backend Server

```bash
npm run dev
```

- **Health check:** `GET http://localhost:5000/health`
- **Swagger UI:** `http://localhost:5000/api-docs`

---

## Frontend Setup & Run

### 1. Install Frontend Dependencies

```bash
cd Frontend
npm install
```

### 2. Configure Frontend Environment Variables (Optional)

Create `Frontend/.env` from `Frontend/.env.example` if your backend runs on a different URL (defaults to `http://localhost:5000/api`):

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Start the Frontend Dev Server

```bash
npm run dev
```

Open **`http://localhost:5173`** in your browser.

### Role-Based Portal Routing

When a user logs in, `LoginPage` / `ProtectedRoute` automatically directs them to their portal based on `user.role`:
- **`admin`** → `/admin` (**Admin Portal**): Manage Employees, Departments, Projects, Project Managers, and Project Statuses.
- **`manager`** → `/manager` (**Manager Portal**): View direct-report team, own department & profile, manage assigned projects' status, and add/remove direct reports on assigned projects.
- **`employee`** → `/employee` (**Employee Portal**): View own profile, own department, and assigned projects with project detail view.

---

## Seeded Test Accounts (`@nityasolutions.in`)

All seeded accounts share the default password: **`Password@123`**

| Role | Name | Email | Employee ID | Department | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `admin` | System Admin | `admin@nityasolutions.in` | — | — | — |
| `manager` | Rahul Sharma | `rahul.sharma@nityasolutions.in` | `EMP001` | Engineering | Active |
| `manager` | Priya Nair | `priya.nair@nityasolutions.in` | `EMP002` | Human Resources | Active |
| `manager` | Vikram Reddy | `vikram.reddy@nityasolutions.in` | `EMP003` | Sales & Marketing | Active |
| `manager` | Ananya Iyer | `ananya.iyer@nityasolutions.in` | `EMP004` | Finance | Active |
| `employee` | Arjun Mehta | `arjun.mehta@nityasolutions.in` | `EMP005` | Engineering | Active |
| `employee` | Sneha Kapoor | `sneha.kapoor@nityasolutions.in` | `EMP006` | Engineering | Active |
| `employee` | Karthik Verma | `karthik.verma@nityasolutions.in` | `EMP007` | Engineering | Inactive |
| `employee` | Meera Joshi | `meera.joshi@nityasolutions.in` | `EMP008` | Human Resources | Active |
| `employee` | Rohan Gupta | `rohan.gupta@nityasolutions.in` | `EMP009` | Sales & Marketing | Active |
| `employee` | Divya Patel | `divya.patel@nityasolutions.in` | `EMP010` | Finance | Active |

---

## Data Models & Business Rules

1. **User (`Backend/src/models/User.js`):** Authentication (`email`, `password`, `role`) with 1-to-1 `employee` reference for `manager`/`employee` (optional for `admin`), `bcryptjs` pre-save hashing, `select: false`, and `toJSON` password stripping.
2. **Employee (`Backend/src/models/Employee.js`):** Profile, `department`, self-referenced `manager` (cannot be own manager), non-future `joiningDate`, and `Active`/`Inactive` status.
3. **Department (`Backend/src/models/Department.js`):** Department details and optional `manager` validated to belong to that department.
4. **Project (`Backend/src/models/Project.js`):** Project details, `department`, `manager` (`Employee` ref), `teamMembers` (`Employee` ref array, deduplicated), `createdBy` (`User` ref), `status`, `priority`, and `endDate >= startDate` check.

---

## API Endpoints

### 1. Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/create-admin` | Initial setup | Creates the first Admin account (`403` once an Admin exists) |
| `POST` | `/api/auth/register` | Public | Employee self-registration (forces `role: employee`) |
| `POST` | `/api/auth/login` | Public | Authenticates user and returns a JWT |
| `GET` | `/api/auth/me` | Authenticated | Returns the logged-in user's details |

### 2. Employees (`/api/employees`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/employees` | Admin | Create an Employee or Manager |
| `GET` | `/api/employees` | Admin, Manager | List all employees (Admin) or team + self (Manager) |
| `GET` | `/api/employees/:id` | Authenticated | View employee details with role-based restrictions |
| `PUT` | `/api/employees/:id` | Admin | Update employee details and sync linked user fields |
| `DELETE` | `/api/employees/:id` | Admin | Delete employee, linked user, and clear references |

### 3. Departments (`/api/departments`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/departments` | Admin | Create a new department |
| `GET` | `/api/departments` | Authenticated | List all departments (Admin) or own department (Manager / Employee) |
| `GET` | `/api/departments/:id` | Authenticated | View department details (own department only for Manager / Employee) |
| `PUT` | `/api/departments/:id` | Admin | Update department details or assign department manager |
| `DELETE` | `/api/departments/:id` | Admin | Delete department (blocked if employees are assigned) |

### 4. Projects (`/api/projects`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/projects` | Admin | Create a project and assign a manager |
| `GET` | `/api/projects` | Admin | View all projects |
| `GET` | `/api/projects/my-projects` | Authenticated | View assigned projects (Manager / Employee) or all (Admin) |
| `GET` | `/api/projects/:id` | Authenticated | View project details with role-based restrictions |
| `PUT` | `/api/projects/:id` | Admin | Update project details |
| `DELETE` | `/api/projects/:id` | Admin | Delete project |
| `PATCH` | `/api/projects/:id/assign-manager` | Admin | Assign or change project manager |
| `PATCH` | `/api/projects/:id/status` | Admin, Manager | Update project status (Manager: assigned projects only) |
| `GET` | `/api/projects/:id/team` | Admin, Manager | View project team (Manager: assigned projects only) |
| `POST` | `/api/projects/:id/team` | Manager | Add direct-report employees from the project department (no duplicates) |
| `DELETE` | `/api/projects/:id/team/:employeeId` | Manager | Remove employee from assigned project |

---

## Testing APIs with Swagger UI

1. Start the backend (`npm run dev` inside `Backend/`).
2. Open **`http://localhost:5000/api-docs`**.
3. Call **`POST /api/auth/login`** with e.g. `admin@nityasolutions.in` and `Password@123`.
4. Copy the `token`, click **Authorize** in Swagger UI, paste the token, and test any endpoint.
#   e m p l o y e _ o r g a n i z a t i o n _ m a n a g e m e n t _ s y s t e m  
 