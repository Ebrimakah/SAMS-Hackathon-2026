package com.sams.backend.security;

import com.sams.backend.service.LegacyApplicationMigrationService;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
public class LegacyApplicationMigration implements ApplicationRunner {

    private final LegacyApplicationMigrationService migrationService;

    public LegacyApplicationMigration(LegacyApplicationMigrationService migrationService) {
        this.migrationService = migrationService;
    }

    @Override
    public void run(ApplicationArguments arguments) {
        migrationService.migrate();
    }
}
