BEGIN;

INSERT INTO organization_units (name, type, active)
SELECT faculty.name, 'FACULTY', TRUE
FROM (VALUES
    ('Faculty of Applied Mathematics and Cybernetics'),
    ('Faculty of Biology'),
    ('Faculty of Chemistry'),
    ('Faculty of Ecology and Soil Science'),
    ('Faculty of Geography'),
    ('Faculty of Geology'),
    ('Faculty of History'),
    ('Faculty of International Relations and Economy'),
    ('Faculty of Journalism'),
    ('Faculty of Law'),
    ('Faculty of Library Science and Information'),
    ('Faculty of Mechanics and Mathematics'),
    ('Faculty of Oriental Studies'),
    ('Faculty of Philology'),
    ('Faculty of Physics'),
    ('Faculty of Social Science and Psychology')
) AS faculty(name)
WHERE NOT EXISTS (
    SELECT 1
    FROM organization_units existing
    WHERE existing.type = 'FACULTY'
      AND LOWER(existing.name) = LOWER(faculty.name)
);

COMMIT;
