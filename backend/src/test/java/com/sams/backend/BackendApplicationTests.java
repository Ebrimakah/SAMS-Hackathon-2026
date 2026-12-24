package com.sams.backend;

import com.sams.backend.model.OrganizationUnitType;
import com.sams.backend.repository.OrganizationUnitRepository;
import com.sams.backend.security.FacultyCatalog;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@ActiveProfiles("test")
class BackendApplicationTests {

	@Autowired
	private OrganizationUnitRepository organizationUnitRepository;

	@Test
	void contextLoads() {
		var activeFacultyNames = organizationUnitRepository
				.findByTypeAndActiveTrueOrderByNameAsc(OrganizationUnitType.FACULTY)
				.stream()
				.map(faculty -> faculty.getName())
				.collect(Collectors.toSet());

		assertEquals(FacultyCatalog.NAMES.size(), activeFacultyNames.size());
		assertTrue(activeFacultyNames.containsAll(FacultyCatalog.NAMES));
	}

}
