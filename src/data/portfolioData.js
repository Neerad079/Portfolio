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
  { value: "20+", label: "Public Repositories", detail: "Built & Open Sourced" },
  { value: "5★", label: "HackerRank Java Gold" },
];

// `short` is the label used on the orbits in the Stack section.
export const SKILL_CATEGORIES = [
  {
    id: "languages",
    name: "Languages",
    description: "Core languages for systems & algorithms",
    skills: [
      { name: "Java", level: "Advanced", badge: "Primary", highlight: true },
      { name: "C++", level: "Proficient", badge: "Algorithms" },
      { name: "SQL", level: "Proficient", badge: "Queries & DDL" },
      { name: "JavaScript (ES6+)", short: "JavaScript", level: "Proficient", badge: "Frontend" },
      { name: "HTML5 & CSS3", short: "HTML & CSS", level: "Advanced", badge: "Modern UI" },
    ],
  },
  {
    id: "backend",
    name: "Backend Architecture", short: "Backend",
    description: "Robust services & RESTful API layers",
    skills: [
      { name: "Spring Boot 3.x", short: "Spring Boot", level: "Advanced", badge: "Core Framework", highlight: true },
      { name: "Spring Security", level: "Proficient", badge: "Auth Chain", highlight: true },
      { name: "Hibernate ORM", short: "Hibernate", level: "Proficient", badge: "Persistence" },
      { name: "Spring Data JPA", short: "Data JPA", level: "Advanced", badge: "Repositories" },
      { name: "RESTful APIs", short: "REST APIs", level: "Advanced", badge: "HTTP Standards" },
      { name: "JDBC", level: "Proficient", badge: "Raw DB Ops" },
    ],
  },
  {
    id: "security",
    name: "Security & Auth", short: "Security",
    description: "Stateless security & identity protocols",
    skills: [
      { name: "JWT (JSON Web Tokens)", short: "JWT", level: "Proficient", badge: "Stateless Auth", highlight: true },
      { name: "OAuth 2.0", level: "Proficient", badge: "Social / Delegated" },
      { name: "BCrypt Hashing", short: "BCrypt", level: "Proficient", badge: "Credentials" },
      { name: "Role-Based Access (RBAC)", short: "RBAC", level: "Proficient", badge: "Multi-Role" },
    ],
  },
  {
    id: "frontend",
    name: "Frontend Development", short: "Frontend",
    description: "Reactive user interfaces with modern toolchains",
    skills: [
      { name: "React 19", level: "Proficient", badge: "SPA Architecture", highlight: true },
      { name: "Vite", level: "Proficient", badge: "Build Tooling" },
      { name: "Axios", level: "Proficient", badge: "API Integration" },
      { name: "Responsive UI", level: "Advanced", badge: "Mobile / Desktop" },
      { name: "CSS Custom Properties", short: "CSS variables", level: "Advanced", badge: "Design Tokens" },
    ],
  },
  {
    id: "devops",
    name: "DevOps & Databases", short: "DevOps & data",
    description: "Relational persistence, containers, and automated workflows",
    skills: [
      { name: "MySQL 8.0", short: "MySQL", level: "Advanced", badge: "Relational DB", highlight: true },
      { name: "Docker", level: "Proficient", badge: "Containers" },
      { name: "Docker Compose", short: "Compose", level: "Proficient", badge: "Multi-Container", highlight: true },
      { name: "GitHub Actions", level: "Proficient", badge: "Automated CI/CD" },
      { name: "Maven", level: "Proficient", badge: "Build Lifecycle" },
      { name: "Git", level: "Advanced", badge: "Version Control" },
    ],
  },
  {
    id: "testing",
    name: "Testing & Architecture", short: "Testing & design",
    description: "Verification and software engineering patterns",
    skills: [
      { name: "JUnit 5", level: "Advanced", badge: "Unit Testing", highlight: true },
      { name: "Mockito", level: "Advanced", badge: "Mocking & Stubs" },
      { name: "MVC Architecture", short: "MVC", level: "Advanced", badge: "Separation of Concerns" },
      { name: "Repository Pattern", short: "Repository", level: "Advanced", badge: "Data Abstraction" },
      { name: "DTO Pattern", short: "DTOs", level: "Advanced", badge: "Clean Contracts" },
      { name: "Postman", level: "Advanced", badge: "API Verification" },
    ],
  },
];

export const FEATURED_PROJECTS = [
  {
    id: "hireiq",
    name: "HireIQ",
    cover: asset("projects/hireiq-card.webp"),
    title: "HireIQ — AI-Powered Job Assistant",
    tagline: "Full-stack AI Career Platform Built for Razorpay AI BuildAthon 2026",
    badge: "Featured / Hackathon 2026",
    featured: true,
    date: "Aug 2026",
    role: "Full-Stack Developer",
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
      "A full-stack career platform built for the Razorpay AI BuildAthon 2026 that uses structured prompt pipelines with NVIDIA's Nemotron model to score resumes against job descriptions, highlight missing skills, rewrite bullets with Google's X-Y-Z formula, and generate targeted outreach messages.",
    metrics: [
      { label: "AI Features", value: "5 endpoints" },
      { label: "Sign-in", value: "JWT + Google" },
      { label: "CI", value: "GitHub Actions" },
      { label: "Deploy Setup", value: "Docker Compose" },
    ],
    highlights: [
      "Containerized full stack with Docker Compose and automated test/build workflows via GitHub Actions CI/CD.",
      "Five AI features (resume match, diagnosis, bullet rewriting, interview prep and outreach) behind one provider-agnostic AiService.",
      "Saved history and resume endpoints secured with Spring Security, stateless JWT authentication and Google OAuth 2.0 sign-in.",
      "Unit tests for the analysis and history controllers and services with JUnit 5 and Mockito, run in CI on every push to main.",
      "Global error handling with @RestControllerAdvice and DTO validation on incoming requests.",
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
    id: "orbit",
    name: "Orbit",
    cover: asset("projects/orbit-art.webp"),
    title: "Orbit — Employee Lifecycle Portal",
    tagline: "Onboarding-to-Offboarding HR Platform with Enforced Lifecycle State Machines",
    badge: "Internship / Khichad Technologies",
    featured: true,
    date: "Oct – Dec 2026",
    role: "Java Backend Engineer (Intern)",
    github: "https://github.com/Neerad079/orbit",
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
      "An HR portal that takes an employee from onboarding to exit: leave approvals, weekly timesheets with a payroll CSV export, resignations and exit clearance, with separate HR and employee dashboards and an audit log.",
    metrics: [
      { label: "Lifecycle States", value: "4 enforced" },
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
  },
  {
    id: "cicd-pipeline",
    name: "CI/CD Pipeline",
    title: "CI/CD Pipeline — Spring Boot to AWS EC2",
    tagline: "Push-to-Deploy with GitHub Actions and Docker Compose",
    badge: "DevOps / Deployment",
    featured: true,
    date: "Sep 2026",
    role: "Backend Developer",
    github: "https://github.com/Neerad079/GithubActions",
    demo: null,
    stack: [
      "GitHub Actions",
      "Docker Compose",
      "AWS EC2",
      "Maven",
      "Spring Boot 4.1",
      "Java 21",
    ],
    overview:
      "A pipeline that puts a small Spring Boot app on a server with one git push. GitHub Actions builds it with Maven, then connects to an EC2 server over SSH, where Docker Compose rebuilds and restarts the app.",
    metrics: [
      { label: "Trigger", value: "Push to main" },
      { label: "Jobs", value: "Build → Deploy" },
      { label: "Server", value: "AWS EC2" },
      { label: "Runs in", value: "Docker Compose" },
    ],
    highlights: [
      "Split the workflow into two jobs, with the deploy job depending on the build job, so code that doesn't compile never reaches the server.",
      "Deployed over SSH with the server's host, username and private key stored as GitHub Actions secrets instead of in the repo.",
      "Wrote a multi-stage Dockerfile: the app is built on a JDK 21 image, and only the finished jar moves to a smaller JRE image.",
      "Cached Maven dependencies in the build job, and set the container to restart by itself unless it is stopped.",
    ],
    architecture: {
      trigger: "A push to the main branch starts deploy.yaml",
      buildJob: "Ubuntu runner with Temurin JDK 21 and the Maven wrapper",
      deployJob: "SSH into the server, git pull, then docker compose up -d --build",
      container: "Multi-stage image on eclipse-temurin 21 Alpine, served on port 8080",
    },
  },
];


export const EXPERIENCE = [
  {
    company: "Khichad Technologies",
    role: "Java Backend Engineer",
    type: "Internship",
    // Internship period as confirmed by the user.
    period: "Oct 2026 – Dec 2026",
    summary: "Built an employee lifecycle portal: the company's internal HR portal, which takes an employee from onboarding to exit.",
    highlights: [
      "Separate logins for HR and employees, with pages and API routes restricted by role.",
      "Leave approvals and weekly timesheets, with a CSV export for payroll.",
      "Resignations and exit clearance, with changes recorded in an audit log.",
    ],
    stack: ["Java 21", "Spring Boot 4", "Spring Security", "MySQL 8", "Flyway", "Thymeleaf"],
    projectId: "orbit", // the full write-up lives in Selected Work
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
    description: "A push to main builds the app with Maven, then deploys it to EC2 with Docker Compose.",
    tags: ["GitHub Actions", "Docker", "Maven", "CI/CD"],
    github: "https://github.com/Neerad079/GithubActions",
  },
  {
    title: "Inspect-IQ",
    description: "Backend for surprise inspections of public institutions: JWT roles, Redis caching, Docker Compose. AI risk service in progress.",
    tags: ["Spring Boot", "JWT", "Redis", "Docker"],
    github: "https://github.com/Neerad079/Inspect-iq",
  },
];

// Repos shown in the scrolling GitHub band. Descriptions come from each repo's README / description.
export const GITHUB_REPOS = [
  { name: "AI-Resume-Analyzer", label: "HireIQ", description: "AI resume scoring and rewriting on Spring Boot 3.3 + NVIDIA Nemotron, with JWT and Google OAuth.", lang: "Java · React" },
  { name: "orbit", label: "Orbit", description: "Employee lifecycle portal from onboarding to offboarding: state machines, timesheets, audit log.", lang: "Java · Spring Boot 4" },
  { name: "spring-boot-redis-cache", label: "Redis Cache", description: "Redis as a cache-aside layer in front of MySQL in a Spring Boot service.", lang: "Java · Redis" },
  { name: "GithubActions", label: "CI/CD Pipeline", description: "Every push to main builds a Spring Boot app and deploys it to EC2 with GitHub Actions and Docker Compose.", lang: "Java · GitHub Actions" },
  { name: "OAuth2", label: "OAuth2 Portal", description: "Spring Boot 3 app with multi-provider OAuth 2.0 login through Google and GitHub.", lang: "Java · OAuth 2.0" },
  { name: "springboot-docker-mysql", label: "Dockerized API", description: "Spring Boot REST API with MySQL, fully containerized with Docker Compose.", lang: "Java · Docker" },
  { name: "Inspect-iq", label: "Inspect-IQ", description: "Surprise-inspection backend with JWT roles, Redis caching and Docker Compose. AI service in progress.", lang: "Java · Spring Boot" },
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
