// Centralized portfolio data for Neerad S Ramesh
// Grounded strictly in verified facts and codebase repositories

const BASE = import.meta.env.BASE_URL || './';
export const RESUME_FILENAME = "Neerad_Resume_Full_Stack.pdf";
const asset = (path) => `${BASE.endsWith('/') ? BASE : BASE + '/'}${path}`;
export const RESUME_URL = `${BASE.endsWith('/') ? BASE : BASE + '/'}${RESUME_FILENAME}`;

export const PERSONAL_INFO = {
  name: "Neerad S Ramesh",
  role: "Java & Spring Boot Developer",
  tagline: "BUILDING SOFTWARE",
  subTagline:
    "Java & Spring Boot developer building secure REST APIs, full-stack applications, and AI-powered tools with Spring Boot, React, and MySQL. CS undergrad at NIT Srinagar.",
  email: "neeradsramesh@gmail.com",
  phone: "+91 95719 94484",
  github: "https://github.com/Neerad079",
  githubHandle: "github.com/Neerad079",
  publicUrl: "https://neerad079.github.io/Portfolio/",
  resumeUrl: RESUME_URL,
  resumeFilename: RESUME_FILENAME,
  location: "Srinagar, Jammu & Kashmir, India",
  college: "National Institute of Technology, Srinagar",
  status: "Available for internships & software engineering roles",
};

export const STATS = [
  { value: "4+", label: "Full-Stack Projects", detail: "Built & Open Sourced" },
  { value: "5★", label: "HackerRank Java Gold" },
];

export const SKILL_CATEGORIES = [
  {
    id: "languages",
    name: "Languages",
    description: "Core languages for systems & algorithms",
    skills: [
      { name: "Java", level: "Advanced", badge: "Primary", highlight: true },
      { name: "C++", level: "Proficient", badge: "Algorithms" },
      { name: "SQL", level: "Proficient", badge: "Queries & DDL" },
      { name: "JavaScript (ES6+)", level: "Proficient", badge: "Frontend" },
      { name: "HTML5 & CSS3", level: "Advanced", badge: "Modern UI" },
    ],
  },
  {
    id: "backend",
    name: "Backend Architecture",
    description: "Robust services & RESTful API layers",
    skills: [
      { name: "Spring Boot 3.x", level: "Advanced", badge: "Core Framework", highlight: true },
      { name: "Spring Security", level: "Proficient", badge: "Auth Chain", highlight: true },
      { name: "Hibernate ORM", level: "Proficient", badge: "Persistence" },
      { name: "Spring Data JPA", level: "Advanced", badge: "Repositories" },
      { name: "RESTful APIs", level: "Advanced", badge: "HTTP Standards" },
      { name: "JDBC", level: "Proficient", badge: "Raw DB Ops" },
    ],
  },
  {
    id: "security",
    name: "Security & Auth",
    description: "Stateless security & identity protocols",
    skills: [
      { name: "JWT (JSON Web Tokens)", level: "Proficient", badge: "Stateless Auth", highlight: true },
      { name: "OAuth 2.0", level: "Proficient", badge: "Social / Delegated" },
      { name: "BCrypt Hashing", level: "Proficient", badge: "Credentials" },
      { name: "Role-Based Access (RBAC)", level: "Proficient", badge: "Multi-Role" },
    ],
  },
  {
    id: "frontend",
    name: "Frontend Development",
    description: "Reactive user interfaces with modern toolchains",
    skills: [
      { name: "React 19", level: "Proficient", badge: "SPA Architecture", highlight: true },
      { name: "Vite", level: "Proficient", badge: "Build Tooling" },
      { name: "Axios", level: "Proficient", badge: "API Integration" },
      { name: "Responsive UI", level: "Advanced", badge: "Mobile / Desktop" },
      { name: "CSS Custom Properties", level: "Advanced", badge: "Design Tokens" },
    ],
  },
  {
    id: "devops",
    name: "DevOps & Databases",
    description: "Relational persistence, containers, and automated workflows",
    skills: [
      { name: "MySQL 8.0", level: "Advanced", badge: "Relational DB", highlight: true },
      { name: "Docker", level: "Proficient", badge: "Containers" },
      { name: "Docker Compose", level: "Proficient", badge: "Multi-Container", highlight: true },
      { name: "GitHub Actions", level: "Proficient", badge: "Automated CI/CD" },
      { name: "Maven", level: "Proficient", badge: "Build Lifecycle" },
      { name: "Git", level: "Advanced", badge: "Version Control" },
    ],
  },
  {
    id: "testing",
    name: "Testing & Architecture",
    description: "Verification and software engineering patterns",
    skills: [
      { name: "JUnit 5", level: "Advanced", badge: "Unit Testing", highlight: true },
      { name: "Mockito", level: "Advanced", badge: "Mocking & Stubs" },
      { name: "MVC Architecture", level: "Advanced", badge: "Separation of Concerns" },
      { name: "Repository Pattern", level: "Advanced", badge: "Data Abstraction" },
      { name: "DTO Pattern", level: "Advanced", badge: "Clean Contracts" },
      { name: "Postman", level: "Advanced", badge: "API Verification" },
    ],
  },
];

export const FEATURED_PROJECTS = [
  {
    id: "hireiq",
    name: "HireIQ",
    cover: asset("projects/hireiq.webp"),
    title: "HireIQ — AI-Powered Job Assistant",
    tagline: "Full-stack AI Career Platform Built for Razorpay AI BuildAthon 2026",
    badge: "Featured / Hackathon 2026",
    featured: true,
    date: "Aug 2026",
    role: "Lead Full-Stack Developer",
    github: "https://github.com/Neerad079/AI-Resume-Analyzer",
    demo: "https://hireiq.neerad.tech/",
    liveUrl: "https://hireiq.neerad.tech/",
    stack: [
      "Spring Boot 3.3",
      "React 19",
      "NVIDIA Nemotron",
      "Google OAuth 2.0",
      "GitHub Actions",
      "Docker Compose",
      "MySQL 8.0",
      "Spring Security",
      "JWT",
      "JUnit 5",
    ],
    overview:
      "A full-stack career platform built for the Razorpay AI BuildAthon 2026 that uses structured prompt pipelines with NVIDIA's Nemotron model to score resumes against job descriptions, highlight missing skills, rewrite bullets with Google's X-Y-Z formula, and generate targeted outreach messages in under 3 seconds.",
    metrics: [
      { label: "Analysis Latency", value: "< 3s" },
      { label: "Test Coverage", value: "80%+" },
      { label: "REST Endpoints", value: "7 Secured" },
      { label: "Deploy Setup", value: "Docker Compose" },
    ],
    highlights: [
      "Containerized full stack with Docker Compose and automated test/build workflows via GitHub Actions CI/CD.",
      "Secured 7 REST endpoints with Spring Security, stateless JWT authentication, and Google OAuth 2.0 social authorization.",
      "Achieved 80%+ line coverage across service and controller layers using JUnit 5 and Mockito stubs.",
      "Engineered global error handling using @ControllerAdvice with custom RFC 7807 problem details and strict DTO validation.",
    ],
    architecture: {
      client: "React 19 SPA + Vite + Responsive CSS design tokens",
      apiGateway: "Spring Boot 3.3 with Spring Security JWT Filter Chain & Google OAuth 2.0",
      aiEngine: "NVIDIA Nemotron pipeline with structured JSON schema responses",
      database: "MySQL 8.0 with Spring Data JPA & Hibernate 6",
      deployment: "Multi-stage Docker containers with automated GitHub Actions CI/CD",
    },
  },
  {
    id: "student-portal",
    name: "Student Portal",
    cover: asset("projects/student-portal.webp"),
    title: "Student Login Portal",
    tagline: "Secured Multi-Role Authentication System with 4-Layer Architecture",
    badge: "Full-Stack Security",
    featured: true,
    date: "Jan – Apr 2025",
    role: "Backend Developer & Team Lead",
    github: "https://github.com/Neerad079/student-portal",
    demo: null,
    stack: [
      "Spring Boot",
      "Spring Security",
      "JWT",
      "Hibernate/JPA",
      "MySQL",
      "BCrypt",
    ],
    overview:
      "An educational identity and session management portal engineered with strict 4-layer separation (Controller, Service, Repository, DTO). Enforces stateless JWT authentication and role-based access control (RBAC) across distinct student and administrator authorization boundaries.",
    metrics: [
      { label: "Commits", value: "40+" },
      { label: "User Roles", value: "2 (Admin/Student)" },
      { label: "Password Hash", value: "BCrypt" },
      { label: "Architecture", value: "4-Layer MVC" },
    ],
    highlights: [
      "Clean 4-layer architecture strictly isolating HTTP transport, business transactions, and persistence concerns.",
      "Stateless Spring Security filter chain with custom JwtAuthFilter and DaoAuthenticationProvider.",
      "Paired JWT token generation (jjwt 0.11.5) for stateless sessions with BCrypt password hashing at rest.",
      "Maintained feature-branch Git workflow across 40+ commits with zero regressions.",
    ],
    architecture: {
      client: "Web UI interfacing with authenticated REST contracts",
      authLayer: "JwtAuthFilter extracting Bearer tokens before UsernamePasswordAuthenticationFilter",
      businessLayer: "Spring Service layer with transaction management",
      persistence: "Hibernate / Spring Data JPA repositories communicating with MySQL",
      integration: "HTTP client communicating with secondary Python analytical microservice",
    },
  },
  {
    id: "google-forms-clone",
    name: "Forms Clone",
    cover: asset("projects/google-forms-clone.webp"),
    title: "Google Forms Clone",
    tagline: "Dynamic Survey Engine with Normalized Schema & Transactional DAO",
    badge: "Database & OOP Architecture",
    featured: true,
    date: "Aug – Nov 2024",
    role: "Backend Developer",
    github: "https://github.com/Neerad079/google-form-clone-backend",
    demo: null,
    stack: [
      "Java",
      "Hibernate ORM",
      "MySQL",
      "JDBC",
      "OOP Design Patterns",
      "HQL Aggregation",
    ],
    overview:
      "A backend survey and form creation engine replicating Google Forms' core dynamic capabilities. Designed around a normalized 4-entity relational schema that handles arbitrary questions (multiple choice, checkboxes, short answer, text) without modifying schema at runtime.",
    metrics: [
      { label: "Entities", value: "4 Normalized" },
      { label: "Rollback Guarantee", value: "100% on failure" },
      { label: "Querying", value: "HQL Aggregation" },
      { label: "Patterns", value: "DAO, Factory, Singleton" },
    ],
    highlights: [
      "Engineered 4-entity normalized MySQL schema (Forms, Questions, Users, Responses) with cascade relationships.",
      "Implemented a transaction-safe Data Access Object (DAO) layer guaranteeing automatic rollback on persistence failures.",
      "Optimized analytical response retrieval using targeted HQL aggregation queries instead of full-table scans.",
      "Applied OOP principles including Factory Pattern for question types and Singleton for database session management.",
    ],
    architecture: {
      domainModel: "Normalized entities: Form (1:N) Question (1:N) Option, Response (1:N) Answer",
      daoLayer: "Hibernate SessionFactory with programmatic transaction demarcation (begin/commit/rollback)",
      queryEngine: "Custom HQL aggregation queries for real-time response distribution calculation",
      database: "MySQL InnoDB engine with foreign key cascading and index optimization",
    },
  },
];


// Built during the Khichad Technologies internship. Shown in Experience, not in Selected Work.
export const ORBIT_PROJECT = {
  id: "orbit-employee-lifecycle",
  name: "Orbit",
  cover: asset("projects/orbit.webp"),
  title: "Orbit — Employee Lifecycle Portal",
  tagline: "Onboarding-to-Offboarding HR Platform with Enforced Lifecycle State Machines",
  badge: "Internship / Khichad Technologies",
  featured: true,
  date: "2026",
  role: "Java Backend Engineer (Intern)",
  github: "https://github.com/Neerad079/Employee-Management-System",
  demo: null,
  stack: [
    "Java 21",
    "Spring Boot 4",
    "Spring Security",
    "Thymeleaf",
    "MySQL 8",
    "Flyway",
    "Spring Data JPA",
    "JUnit 5",
  ],
  overview:
    "A full-stack employee lifecycle portal that serves both employees and the People Team (HR) from onboarding to offboarding. Covers leave management, weekly timesheets with payroll CSV export, onboarding and exit task workflows, role-based dashboards, and a complete audit trail, all driven by strict enum state machines and Flyway-governed schema.",
  metrics: [
    { label: "Lifecycle States", value: "Onboarding → Exited" },
    { label: "Schema Migrations", value: "Flyway V1–V7" },
    { label: "Test Classes", value: "30+" },
    { label: "User Roles", value: "2 (HR / Employee)" },
  ],
  highlights: [
    "Modeled the employee lifecycle as an enforced state machine (ONBOARDING → ACTIVE → NOTICE_PERIOD → EXITED) with automatic promotion once every onboarding task is verified, and soft exit that disables access and expires live sessions atomically.",
    "Secured the portal with Spring Security session auth, BCrypt hashing, single-session enforcement, forced first-login password reset, and @PreAuthorize method-level RBAC; self-service identity is always derived server-side, never from client IDs.",
    "Built leave management (working-day calculation excluding holidays, overlap 409s, insufficient-balance 422s, no HR self-approval) and weekly timesheets with DRAFT → SUBMITTED → APPROVED review and payroll CSV export.",
    "Persisted login events, lifecycle transitions, approvals, and separation decisions to an audit log; optional email notifications fail safe so SMTP outages never roll back business transactions.",
  ],
  architecture: {
    client: "Server-rendered Thymeleaf UI with a custom 'time card' design system and system-aware dark mode",
    security: "Spring Security sessions, BCrypt, SessionRegistry single-session limit, and @PreAuthorize RBAC",
    domain: "Enum state machines for employee, leave, separation, and task status with immutable record DTOs",
    persistence: "MySQL 8 schema owned by Flyway V1–V7 migrations, validated by Hibernate on startup",
    errorHandling: "Dual handlers: JSON ApiErrorResponse for REST, styled Thymeleaf error views for UI routes",
  },
};

export const EXPERIENCE = [
  {
    company: "Khichad Technologies",
    role: "Java Backend Engineer",
    type: "Internship",
    // Internship period as confirmed by the user.
    period: "Oct 2026 – Dec 2026",
    summary:
      "Built Orbit, an employee lifecycle portal that takes an employee from onboarding to offboarding, end to end on Spring Boot 4 and Java 21: security, domain model, schema, tests and the UI on top.",
    highlights: [
      "Designed the employee lifecycle as an enforced state machine, with automatic promotion once onboarding is verified and a soft exit that disables access and expires live sessions in one transaction.",
      "Secured every route with Spring Security sessions, BCrypt, single-session enforcement and @PreAuthorize RBAC, deriving self-service identity on the server, never from client IDs.",
      "Owned the schema through Flyway migrations V1 to V7 with Hibernate validation on startup, and covered services, repositories and UI flows with 30+ test classes.",
      "Shipped leave management, weekly timesheets with payroll CSV export, and an audit trail of every lifecycle decision.",
    ],
    lifecycle: ["Onboarding", "Active", "Notice period", "Exited"],
    project: ORBIT_PROJECT,
  },
];

export const OTHER_PROJECTS = [
  {
    title: "Spring Boot Redis Cache",
    description: "Redis cache integration with Spring Boot for caching entity lookups.",
    tags: ["Spring Boot", "Redis", "Caching"],
    github: "https://github.com/Neerad079/spring-boot-redis-cache",
  },
  {
    title: "Automated GitHub Actions CI/CD",
    description: "Automated CI/CD workflows running Maven builds, unit testing, and Docker packaging.",
    tags: ["GitHub Actions", "Docker", "Maven", "CI/CD"],
    github: "https://github.com/Neerad079/GithubActions",
  },
  {
    title: "Inspect-IQ",
    description: "Technical diagnostic and code inspection utility developed for rapid project audits.",
    tags: ["Java", "CLI Tools", "Static Analysis"],
    github: "https://github.com/Neerad079/Inspect-iq",
  },
];

// Repos shown in the scrolling GitHub band. Descriptions come from each repo's README / description.
export const GITHUB_REPOS = [
  { name: "AI-Resume-Analyzer", label: "HireIQ", description: "AI resume scoring and rewriting on Spring Boot 3.3 + NVIDIA Nemotron, with JWT and Google OAuth.", lang: "Java · React" },
  { name: "Employee-Management-System", label: "Orbit", description: "Employee lifecycle portal from onboarding to offboarding: state machines, timesheets, audit log.", lang: "Java · Spring Boot 4" },
  { name: "student-portal", label: "Student Portal", description: "Multi-role portal with stateless JWT auth, BCrypt and RBAC on a strict 4-layer backend.", lang: "Java · Spring Security" },
  { name: "google-form-clone-backend", label: "Forms Clone", description: "Google Form clone backend using Spring Boot, JPA, Hibernate and MySQL.", lang: "Java · Hibernate" },
  { name: "spring-boot-redis-cache", label: "Redis Cache", description: "Redis as a cache-aside layer in front of MySQL in a Spring Boot service.", lang: "Java · Redis" },
  { name: "GithubActions", label: "CI/CD Pipeline", description: "Every push to main builds, tests and deploys a Spring Boot app with GitHub Actions, Docker and EC2.", lang: "Java · GitHub Actions" },
  { name: "OAuth2", label: "OAuth2 Portal", description: "Spring Boot 3 app with multi-provider OAuth 2.0 login through Google and GitHub.", lang: "Java · OAuth 2.0" },
  { name: "springboot-docker-mysql", label: "Dockerized API", description: "Spring Boot REST API with MySQL, fully containerized with Docker Compose.", lang: "Java · Docker" },
  { name: "Inspect-iq", label: "Inspect-IQ", description: "Technical diagnostic and code inspection utility developed for rapid project audits.", lang: "Java" },
  { name: "neetcode-submissions", label: "NeetCode", description: "My NeetCode.io problem submissions.", lang: "Java · DSA" },
].map((r) => ({ ...r, url: `https://github.com/Neerad079/${r.name}` }));

export const EDUCATION = [
  {
    institution: "National Institute of Technology, Srinagar",
    shortName: "NIT Srinagar",
    degree: "Bachelor of Technology in Computer Science and Engineering",
    period: "Aug 2024 – May 2028 (Expected)",
    score: "CGPA: 7.5 / 10.0",
    highlights: [
      "Rigorous coursework in Data Structures & Algorithms, Database Management Systems, Computer Networks, and Object-Oriented Software Engineering.",
      "Active participant in technical hackathons, algorithmic problem solving, and backend engineering workshops.",
      "Hands-on development of full-stack applications and backend services with Spring Boot and React.",
    ],
  },
];

export const ACHIEVEMENTS = [
  {
    title: "HackerRank Java 5-Star Gold Badge",
    issuer: "HackerRank",
    year: "2025",
    category: "Java Language & OOP",
    description:
      "Earned 5-Star Gold Badge in Java on HackerRank, demonstrating proficiency in core language fundamentals, OOP design, polymorphism, and problem solving.",
    badgeColor: "#f59e0b",
  },
  {
    title: "Razorpay AI BuildAthon 2026 Contender",
    issuer: "Razorpay",
    year: "2026",
    category: "AI & Full-Stack Systems",
    description:
      "Engineered HireIQ within hackathon timeline, pairing Spring Boot 3.3 backend security with NVIDIA Nemotron prompt pipelines and React 19 UI.",
    badgeColor: "#3b82f6",
  },
];
