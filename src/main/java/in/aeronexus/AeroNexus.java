package in.aeronexus;

import java.util.*;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@SpringBootApplication
@RestController
public class AeroNexus {
  public static void main(String[] args) {
    SpringApplication.run(AeroNexus.class, args);
  }

  @Bean
  BCryptPasswordEncoder encoder() {
    return new BCryptPasswordEncoder(11);
  }

  @Bean
  UserDetailsService users(JdbcTemplate db) {
    return name ->
        db
            .query(
                "select * from accounts where login=?",
                (r, i) ->
                    User.withUsername(r.getString("login"))
                        .password(r.getString("password_hash"))
                        .roles(r.getString("authority"))
                        .build(),
                name.toLowerCase(Locale.ROOT))
            .stream()
            .findFirst()
            .orElseThrow(() -> new UsernameNotFoundException("Unknown user"));
  }

  @Bean
  SecurityFilterChain security(HttpSecurity h) throws Exception {
    return h.authorizeHttpRequests(
            a ->
                a.requestMatchers("/api/admin/**")
                    .hasRole("ADMIN")
                    .requestMatchers("/api/csrf", "/api/register", "/api/departures")
                    .permitAll()
                    .requestMatchers("/api/**")
                    .authenticated()
                    .anyRequest()
                    .permitAll())
        .formLogin(
            l ->
                l.loginProcessingUrl("/api/login")
                    .successHandler((q, r, a) -> r.setStatus(204))
                    .failureHandler((q, r, e) -> r.setStatus(401)))
        .logout(l -> l.logoutUrl("/api/logout").logoutSuccessHandler((q, r, a) -> r.setStatus(204)))
        .exceptionHandling(e -> e.authenticationEntryPoint((q, r, x) -> r.setStatus(401)))
        .build();
  }

  @GetMapping("/api/csrf")
  Map<String, String> csrf(CsrfToken t) {
    return Map.of("token", t.getToken());
  }

  @org.springframework.beans.factory.annotation.Autowired JdbcTemplate db;

  @PostMapping("/api/register")
  void register(@RequestBody Map<String, String> body) {
    String login = body.getOrDefault("username", "").toLowerCase(Locale.ROOT);
    String password = body.getOrDefault("password", "");
    if (!login.matches("[a-z0-9_]{3,32}") || login.equals("admin") || !valid(password))
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    db.update("insert into accounts values(?,?,?)", login, encoder().encode(password), "PASSENGER");
  }

  private boolean valid(String p) {
    return p.length() >= 10 && p.getBytes(java.nio.charset.StandardCharsets.UTF_8).length <= 72;
  }

  @Bean
  ApplicationRunner init(BCryptPasswordEncoder encoder) {
    return args -> {
      String p = System.getenv("AERO_ADMIN_PASSWORD");
      if (p != null
          && !p.isBlank()
          && db.queryForObject("select count(*) from accounts where login='admin'", Integer.class)
              == 0) {
        if (!valid(p))
          throw new IllegalArgumentException(
              "Admin password must be 10 to 72 bytes, at least 10 characters");
        db.update("insert into accounts values(?,?,?)", "admin", encoder.encode(p), "ADMIN");
      }
      if (db.queryForObject("select count(*) from operations", Integer.class) == 0)
        db.update("insert into operations values(1,0,?)", Schedule.seed());
    };
  }

  @RestControllerAdvice
  static class Errors {
    @ExceptionHandler(org.springframework.dao.DataIntegrityViolationException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    Map<String, String> duplicate() {
      return Map.of("message", "Seat or account already taken. Refresh and try again.");
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    Map<String, String> invalid() {
      return Map.of("message", "Check the submitted details.");
    }
  }
}
