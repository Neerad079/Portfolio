// Architecture deep-dives shown in the "How I build" section
export const ARCH_TABS = [
  {
    id: 'hireiq',
    label: 'HireIQ AI Pipeline',
    shortLabel: 'HireIQ AI',
    system: 'AI-Resume-Analyzer (Spring Boot 3.3 + NVIDIA Nemotron)',
    systemShort: 'HireIQ • Spring Boot + NVIDIA',
    codeFile: 'AnalysisService.java',
    summary: 'Sub-3s Prompt Orchestration Pipeline',
    liveUrl: 'https://hireiq.neerad.tech/',
    flow: [
      { step: '1. Ingestion', desc: 'React 19 SPA sends candidate resume text and target JD to /api/analysis/match' },
      { step: '2. Security Gate', desc: 'JwtAuthFilter validates Bearer token and authenticates request in SecurityContext' },
      { step: '3. Prompt Engineering', desc: 'AnalysisService injects sanitized inputs into strict RECRUITER_PROMPT JSON schema' },
      { step: '4. NVIDIA Nemotron API', desc: 'AiService sends payload to NVIDIA Nemotron requesting raw structured JSON' },
      { step: '5. Jackson Deserialization', desc: 'Maps response into MatchResponse DTO containing matchScore, missingSkills & atsFlags' },
      { step: '6. Persistence', desc: 'HistoryService asynchronously logs analysis result into MySQL 8.0' },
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
    system: 'HireIQ & Student Portal Stateless Auth Chain',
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
    code: `// HireIQ & Student Portal: JwtAuthFilter.java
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
    id: 'database',
    label: 'Transactional DAO & Schema',
    shortLabel: 'Database DAO',
    system: 'Google Forms Clone (Hibernate ORM + MySQL 8.0)',
    systemShort: 'Forms Clone • Hibernate ORM',
    codeFile: 'FormDAOImpl.java',
    summary: 'Normalized 4-Entity Schema with Programmatic Rollback',
    flow: [
      { step: '1. Form Definition', desc: 'Dynamic schema supports text, multiple choice, & checkboxes' },
      { step: '2. SessionFactory', desc: 'Thread-safe Singleton SessionFactory provides active session' },
      { step: '3. Transaction Begin', desc: 'Programmatic transaction.begin() with strict try-catch-finally block' },
      { step: '4. Cascading Persistence', desc: 'Form -> Questions -> Options cascade safely with foreign key constraints' },
      { step: '5. Failure Guard', desc: 'On SQL/Validation exception, automatic transaction.rollback() triggers' },
      { step: '6. Aggregated Retrieval', desc: 'HQL GROUP BY queries compute respondent distribution in 1 roundtrip' },
    ],
    code: `// Google Forms Clone: FormDAOImpl.java
public class FormDAOImpl implements FormDAO {
    private final SessionFactory sessionFactory = HibernateUtil.getSessionFactory();

    @Override
    public boolean saveFormWithQuestions(Form form, List<Question> questions) {
        Transaction tx = null;
        try (Session session = sessionFactory.openSession()) {
            tx = session.beginTransaction();
            session.persist(form);
            for (Question q : questions) {
                q.setForm(form);
                session.persist(q);
            }
            tx.commit();
            return true;
        } catch (HibernateException ex) {
            if (tx != null && tx.isActive()) tx.rollback();
            logger.error("Transaction rolled back safely: {}", ex.getMessage());
            return false;
        }
    }
}`,
  },
];

