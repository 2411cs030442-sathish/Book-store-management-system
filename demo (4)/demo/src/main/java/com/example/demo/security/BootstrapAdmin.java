package com.example.demo.security;

import com.example.demo.user.AppUser;
import com.example.demo.user.Role;
import com.example.demo.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.security.SecureRandom;

@Configuration
@RequiredArgsConstructor
public class BootstrapAdmin {
    private static final Logger log = LoggerFactory.getLogger(BootstrapAdmin.class);
    private static final char[] PASSWORD_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%".toCharArray();
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Bean
    CommandLineRunner createInitialAdmin(
            @Value("${app.bootstrap-admin.email:admin@booknest.local}") String email,
            @Value("${app.bootstrap-admin.password:}") String suppliedPassword) {
        return args -> {
            String normalizedEmail = email.trim().toLowerCase();
            if (!suppliedPassword.isBlank()) {
                AppUser admin = userRepository.findByEmailIgnoreCase(normalizedEmail).orElseGet(() -> AppUser.builder()
                        .displayName("BookNest Administrator")
                        .email(normalizedEmail)
                        .role(Role.ADMIN)
                        .build());
                admin.setPasswordHash(passwordEncoder.encode(suppliedPassword));
                admin.setRole(Role.ADMIN);
                admin.setActive(true);
                userRepository.save(admin);
                log.info("Bootstrap administrator is ready: {}", normalizedEmail);
                return;
            }
            if (userRepository.count() > 0) return;
            String password = randomPassword();
            userRepository.save(AppUser.builder()
                    .displayName("BookNest Administrator")
                    .email(normalizedEmail)
                    .passwordHash(passwordEncoder.encode(password))
                    .role(Role.ADMIN)
                    .active(true)
                    .build());
            log.warn("Initial admin created: {}. Temporary password: {}. Set BOOTSTRAP_ADMIN_PASSWORD before production.", normalizedEmail, password);
        };
    }

    private String randomPassword() {
        SecureRandom random = new SecureRandom();
        StringBuilder password = new StringBuilder(20);
        for (int i = 0; i < 20; i++) password.append(PASSWORD_CHARS[random.nextInt(PASSWORD_CHARS.length)]);
        return password.toString();
    }
}
