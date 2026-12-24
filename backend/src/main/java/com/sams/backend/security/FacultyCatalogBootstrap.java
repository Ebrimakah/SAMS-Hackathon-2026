package com.sams.backend.security;

import com.sams.backend.service.OrganizationUnitService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(-1)
public class FacultyCatalogBootstrap implements ApplicationRunner {

    private static final Logger logger = LoggerFactory.getLogger(FacultyCatalogBootstrap.class);

    private final OrganizationUnitService organizationUnitService;

    public FacultyCatalogBootstrap(OrganizationUnitService organizationUnitService) {
        this.organizationUnitService = organizationUnitService;
    }

    @Override
    public void run(ApplicationArguments arguments) {
        int changed = organizationUnitService.ensureFacultyCatalog();
        logger.info("Faculty catalog reconciliation completed; entries created or activated={}.",
                changed);
    }
}
