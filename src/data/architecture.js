// Architecture deep-dives shown in the "How I build" section
export const ARCH_TABS = [
  {
    id: 'hireiq',
    label: 'HireIQ AI Pipeline',
    shortLabel: 'HireIQ AI',
    system: 'AI-Resume-Analyzer (Spring Boot 3.3 + NVIDIA Nemotron)',
    systemShort: 'HireIQ • Spring Boot + NVIDIA',
    codeFile: 'AnalysisService.java',
    summary: 'Prompt Orchestration Pipeline',
    liveUrl: 'https://hireiq.neerad.tech/',
    flow: [
      { step: '1. Ingestion', desc: 'React 19 SPA sends candidate resume text and target JD to /api/analysis/match' },
      { step: '2. Security Gate', desc: 'Analysis routes are open; JwtAuthFilter guards saved history and resumes with a Bearer token' },
      { step: '3. Prompt Engineering', desc: 'AnalysisService injects sanitized inputs into strict RECRUITER_PROMPT JSON schema' },
      { step: '4. NVIDIA Nemotron API', desc: 'AiService sends payload to NVIDIA Nemotron requesting raw structured JSON' },
      { step: '5. Jackson Deserialization', desc: 'Maps response into MatchResponse DTO containing matchScore, missingSkills & atsFlags' },
      { step: '6. Persistence', desc: 'Signed-in users save results through /api/history/save into MySQL 8.0' },
    ],
    code: `// HireIQ: AnalysisService.java
@Service
@RequiredArgsConstructor
@Slf4j
public class AnalysisService {
    private final AiService aiService;

    public MatchResponse analyzeMatch(MatchRequest request) {
        String userMessage = String.format("""
                === JOB DESCRIPTION ===
                %s
                === CANDIDATE RESUME ===
                %s
                """, request.getJobDescription(), request.getResumeText());

        String aiResponse = aiService.chat(RECRUITER_PROMPT, userMessage);

        try {
            String jsonContent = extractJson(aiResponse);
            ObjectMapper mapper = buildMapper();
            Map<String, Object> parsed = mapper.readValue(jsonContent, new TypeReference<>() {});

            return MatchResponse.builder()
                    .matchScore(((Number) parsed.getOrDefault("matchScore", 50)).intValue())
                    .recommendation((String) parsed.getOrDefault("recommendation", "Submit with Tailoring"))
                    .missingSkills(toStringList(parsed.get("missingSkills")))
                    .atsFlags(toStringList(parsed.get("atsFlags")))
                    .honestTake((String) parsed.getOrDefault("honestTake", ""))
                    .build();
        } catch (Exception e) {
            log.error("Failed to parse Recruiter AI response", e);
            throw new RuntimeException("Failed to parse Recruiter AI response", e);
        }
    }
}`,
  },
  {
    id: 'security',
    label: 'Spring Security Filter',
    shortLabel: 'Spring Security',
    system: 'HireIQ Stateless Auth Chain',
    systemShort: 'HireIQ • Stateless Auth Chain',
    codeFile: 'JwtAuthFilter.java',
    summary: 'Stateless JWT Filter Chain Architecture',
    flow: [
      { step: '1. HTTP Request', desc: 'Client transmits request with Authorization: Bearer <token> carrying the application JWT (issued after standard credentials or Google OAuth 2.0 sign-in)' },
      { step: '2. JwtAuthFilter', desc: 'OncePerRequestFilter intercepts request and checks Authorization header' },
      { step: '3. Token Extraction', desc: 'JwtService extracts userEmail from token claims' },
      { step: '4. UserDetails Load', desc: 'UserRepository queries user identity and loads GrantedAuthorities' },
      { step: '5. Context Set', desc: 'UsernamePasswordAuthenticationToken configured in SecurityContextHolder' },
      { step: '6. Route Guard', desc: 'Controller endpoints enforce authenticated access or role requirements' },
    ],
    code: `// HireIQ: JwtAuthFilter.java (simplified)
@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final UserRepository userRepository;

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {
        final String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        final String jwt = authHeader.substring(7);
        try {
            final String userEmail = jwtService.extractUsername(jwt);
            if (userEmail != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                userRepository.findByEmail(userEmail).ifPresent(user -> {
                    if (jwtService.isTokenValid(jwt, user)) {
                        var authToken = new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());
                        authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                        SecurityContextHolder.getContext().setAuthentication(authToken);
                    }
                });
            }
        } catch (JwtException e) {
            // Expired or invalid token; proceed as unauthenticated
        }

        filterChain.doFilter(request, response);
    }
}`,
  },
  {
    id: 'lifecycle',
    label: 'Lifecycle State Machine',
    shortLabel: 'State Machine',
    system: 'Orbit (Spring Boot 4 + Flyway + MySQL 8)',
    systemShort: 'Orbit • Spring Boot 4',
    codeFile: 'OnboardingService.java',
    summary: 'Enforced Employee Lifecycle with Automatic Promotion',
    flow: [
      { step: '1. HR Creates Employee', desc: 'Employee starts in ONBOARDING with tasks generated from a template' },
      { step: '2. Employee Completes Task', desc: 'Task moves TODO to DONE; identity comes from the session, never the client' },
      { step: '3. HR Verifies', desc: '@PreAuthorize(HR) and a self-verification guard; TaskStatus.canTransitionTo() rejects invalid jumps' },
      { step: '4. Transaction', desc: '@Transactional: verify the task and count unverified tasks in one unit of work' },
      { step: '5. Auto-Promotion', desc: 'When every task is VERIFIED, the employee moves ONBOARDING to ACTIVE' },
      { step: '6. Audit and Notify', desc: 'AuditService records ONBOARDING_COMPLETED; optional email never rolls back the change' },
    ],
    code: `// Orbit: OnboardingService.java (trimmed)
@Transactional
@PreAuthorize("hasRole('HR')")
public OnboardingTaskResponse verifyTask(Long taskId) {
    CustomUserDetails verifier = currentUserService.getCurrentUser();
    OnboardingTask task = taskRepository.findWithDetailsById(taskId)
            .orElseThrow(() -> new ResourceNotFoundException("Onboarding task with id " + taskId + " not found"));

    if (verifier.getEmployeeId() != null
            && verifier.getEmployeeId().equals(task.getEmployee().getEmployeeId())) {
        throw new AccessDeniedException("You cannot verify your own onboarding tasks");
    }
    if (!task.getStatus().canTransitionTo(TaskStatus.VERIFIED)) {
        throw new InvalidStateException("Task must be DONE before HR can verify it");
    }

    task.setStatus(TaskStatus.VERIFIED);
    OnboardingTask saved = taskRepository.save(task);

    Employee employee = saved.getEmployee();
    if (employee.getStatus() == EmployeeStatus.ONBOARDING) {
        long totalTasks = taskRepository.countByEmployee_EmployeeId(employee.getEmployeeId());
        long unverifiedTasks = taskRepository.countByEmployee_EmployeeIdAndStatusNot(
                employee.getEmployeeId(), TaskStatus.VERIFIED);
        if (totalTasks > 0 && unverifiedTasks == 0) {
            employee.setStatus(EmployeeStatus.ACTIVE);
            employeeRepository.save(employee);
            auditService.record(AuditAction.ONBOARDING_COMPLETED, "EMPLOYEE",
                    employee.getEmployeeId(), "All " + totalTasks + " onboarding tasks verified");
        }
    }
    return OnboardingMapper.toTaskResponse(saved);
}`,
  },
];

