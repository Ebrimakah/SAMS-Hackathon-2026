BEGIN;

UPDATE users AS user_account
SET faculty_unit_id = faculty.id
FROM organization_units AS faculty
WHERE user_account.faculty_unit_id IS NULL
  AND faculty.type = 'FACULTY'
  AND faculty.active = TRUE
  AND LOWER(user_account.faculty) = LOWER(faculty.name);

UPDATE users AS user_account
SET department_unit_id = department.id
FROM organization_units AS department
JOIN organization_units AS faculty
  ON faculty.id = department.parent_id
WHERE user_account.department_unit_id IS NULL
  AND department.type = 'DEPARTMENT'
  AND department.active = TRUE
  AND faculty.type = 'FACULTY'
  AND LOWER(user_account.faculty) = LOWER(faculty.name)
  AND LOWER(user_account.department) = LOWER(department.name);

UPDATE applications AS application
SET student_user_id = matched_user.id
FROM (
    SELECT LOWER(email) AS normalized_email, MIN(id) AS id
    FROM users
    GROUP BY LOWER(email)
    HAVING COUNT(*) = 1
) AS matched_user
WHERE application.student_user_id IS NULL
  AND LOWER(application.student_email) = matched_user.normalized_email;

UPDATE applications AS application
SET faculty_unit_id = COALESCE(application.faculty_unit_id, faculty.id),
    current_department_id = COALESCE(application.current_department_id, faculty.id)
FROM organization_units AS faculty
WHERE (application.faculty_unit_id IS NULL OR application.current_department_id IS NULL)
  AND faculty.type = 'FACULTY'
  AND faculty.active = TRUE
  AND LOWER(application.faculty) = LOWER(faculty.name);

COMMIT;
