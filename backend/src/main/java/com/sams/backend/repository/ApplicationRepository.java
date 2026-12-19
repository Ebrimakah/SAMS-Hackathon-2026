
package com.sams.backend.repository;

import com.sams.backend.model.Application;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ApplicationRepository extends JpaRepository<Application, Long> {

    List<Application> findByStudentEmailIgnoreCaseOrderBySubmissionDateDesc(String studentEmail);

    List<Application> findByFacultyIgnoreCaseOrderBySubmissionDateDesc(String faculty);

    List<Application> findByForwardedToAdministrationTrueOrderBySubmissionDateDesc();

    List<Application> findAllByOrderBySubmissionDateDesc();

    List<Application> findByStatusIn(List<String> statuses);

}
