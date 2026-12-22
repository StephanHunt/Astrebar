-- Remove Police NCO (นายสิบ) mock tests and add answer key columns for admin grading
ALTER TABLE mock_tests ADD COLUMN answer_key TEXT NOT NULL DEFAULT '';
ALTER TABLE mock_tests ADD COLUMN question_count INTEGER NOT NULL DEFAULT 0;

DELETE FROM mock_tests
WHERE pdf_url LIKE '%police-exam-%'
   OR subject IN ('General Ability', 'Law & Police Act', 'English', 'Thai & IT');

-- Remove materialized default built-in lessons so updated Cadet lessons take effect cleanly
-- (Preserves any custom admin-created lessons with different IDs)
DELETE FROM practice_lessons WHERE id IN ('lesson-1', 'lesson-2', 'lesson-3', 'lesson-4');
