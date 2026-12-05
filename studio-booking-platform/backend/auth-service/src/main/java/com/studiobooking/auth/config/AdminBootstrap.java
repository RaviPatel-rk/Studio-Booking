package com.studiobooking.auth.config;

import com.studiobooking.auth.entity.RoleName;
import com.studiobooking.auth.entity.User;
import com.studiobooking.auth.repository.RoleRepository;
import com.studiobooking.auth.repository.UserRepository;
import com.studiobooking.auth.util.Identifiers;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the first ADMIN account, because nothing else can grant the ADMIN role.
 * Does nothing unless email, phone and password are all configured, and never touches an existing email.
 */
@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final String name;
    private final String email;
    private final String phone;
    private final String password;

    public AdminBootstrap(UserRepository userRepository, RoleRepository roleRepository, PasswordEncoder passwordEncoder,
                          @Value("${app.bootstrap-admin.name:Platform Admin}") String name,
                          @Value("${app.bootstrap-admin.email:}") String email,
                          @Value("${app.bootstrap-admin.phone:}") String phone,
                          @Value("${app.bootstrap-admin.password:}") String password) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (email.isBlank() || phone.isBlank() || password.isBlank()) {
            return;
        }
        String normalizedEmail = Identifiers.normalizeEmail(email);
        String normalizedPhone = Identifiers.normalizePhone(phone);
        if (password.length() < 8) {
            log.warn("Bootstrap admin skipped: password must be at least 8 characters");
            return;
        }
        if (userRepository.existsByEmail(normalizedEmail) || userRepository.existsByPhone(normalizedPhone)) {
            log.info("Bootstrap admin skipped: an account with that email or phone already exists");
            return;
        }

        User admin = new User();
        admin.setName(name);
        admin.setEmail(normalizedEmail);
        admin.setPhone(normalizedPhone);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.getRoles().add(roleRepository.findByRoleName(RoleName.ADMIN)
                .orElseThrow(() -> new IllegalStateException("ADMIN role is missing, check the Flyway migration")));
        userRepository.save(admin);
        log.info("Bootstrap admin created: {}. Remove the BOOTSTRAP_ADMIN_* variables now.", Identifiers.mask(normalizedEmail));
    }
}
