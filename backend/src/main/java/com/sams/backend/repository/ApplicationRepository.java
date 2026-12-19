
package com.sams.backend.repository;

import com.sams.backend.model.Application;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ApplicationRepository extends JpaRepository<Application, Long> {

    // Find applications belonging to a particular faculty
    List<Application> findByFaculty(String faculty);

}
