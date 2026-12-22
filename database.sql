CREATE DATABASE IF NOT EXISTS astrebar
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE astrebar;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  discord_id VARCHAR(255) NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NULL,
  full_name VARCHAR(150) NOT NULL,
  avatar_url TEXT NULL,
  phone_number VARCHAR(50) NULL,
  phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  two_factor_secret VARCHAR(64) NULL,
  language VARCHAR(10) NOT NULL DEFAULT 'en',
  theme VARCHAR(10) NOT NULL DEFAULT 'system',
  preferences JSON NULL,
  role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
  service_branch VARCHAR(32) NULL DEFAULT NULL,
  branch_onboarded BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS mock_tests (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  subject VARCHAR(100) NOT NULL,
  meta_info VARCHAR(100) NOT NULL DEFAULT '150 Questions • 180 Mins',
  pdf_url TEXT NOT NULL,
  answer_key TEXT NULL,
  question_count INT UNSIGNED NOT NULL DEFAULT 0,
  uploaded_by INT UNSIGNED NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_mock_tests_user
    FOREIGN KEY (uploaded_by) REFERENCES users(id)
    ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS focus_sessions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  lesson_title VARCHAR(255) NOT NULL,
  duration_minutes INT UNSIGNED NOT NULL,
  completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_focus_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_checklist_progress (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  item_key VARCHAR(100) NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_item (user_id, item_key),
  CONSTRAINT fk_checklist_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_study_progress (
  user_id INT UNSIGNED PRIMARY KEY,
  progress_json JSON NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_study_progress_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
);

INSERT INTO mock_tests (title, subject, meta_info, pdf_url) VALUES
  ('ข้อสอบนายร้อย จปร. ปี 2550', 'CRMA Cadet', '63 Pages • Actual Exam Paper', './pdfs/crma-cadet-50.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2551', 'CRMA Cadet', '36 Pages • Actual Exam Paper', './pdfs/crma-cadet-51.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2552', 'CRMA Cadet', '40 Pages • Actual Exam Paper', './pdfs/crma-cadet-52.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2553', 'CRMA Cadet', '39 Pages • Actual Exam Paper', './pdfs/crma-cadet-53.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2554', 'CRMA Cadet', '34 Pages • Actual Exam Paper', './pdfs/crma-cadet-54.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2555', 'CRMA Cadet', '66 Pages • Actual Exam Paper', './pdfs/crma-cadet-55.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2556', 'CRMA Cadet', '38 Pages • Actual Exam Paper', './pdfs/crma-cadet-56.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2557', 'CRMA Cadet', '64 Pages • Actual Exam Paper', './pdfs/crma-cadet-57.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2560', 'CRMA Cadet', '34 Pages • Actual Exam Paper', './pdfs/crma-cadet-60.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2562', 'CRMA Cadet', '80 Pages • Actual Exam Paper', './pdfs/crma-cadet-62.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2564', 'CRMA Cadet', '39 Pages • Actual Exam Paper', './pdfs/crma-cadet-64.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2565 (เฉพาะกลุ่ม)', 'CRMA Cadet', '40 Pages • Actual Exam Paper', './pdfs/crma-cadet-65-group.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2565', 'CRMA Cadet', '40 Pages • Actual Exam Paper', './pdfs/crma-cadet-65.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2566', 'CRMA Cadet', '39 Pages • Actual Exam Paper', './pdfs/crma-cadet-66.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2567 (เฉพาะกลุ่ม)', 'CRMA Cadet', '37 Pages • Actual Exam Paper', './pdfs/crma-cadet-67-group.pdf'),
  ('ข้อสอบนายร้อย จปร. ปี 2567', 'CRMA Cadet', '37 Pages • Actual Exam Paper', './pdfs/crma-cadet-67.pdf'),
  ('ข้อสอบนายร้อย นายเรือ ปี 2547', 'Naval Cadet', '34 Pages • Actual Exam Paper', './pdfs/navy-cadet-47.pdf'),
  ('ข้อสอบนายร้อย นายเรือ ปี 2548', 'Naval Cadet', '40 Pages • Actual Exam Paper', './pdfs/navy-cadet-48.pdf'),
  ('ข้อสอบนายร้อย นายเรือ ปี 2549', 'Naval Cadet', '38 Pages • Actual Exam Paper', './pdfs/navy-cadet-49.pdf'),
  ('ข้อสอบนายร้อย นายเรือ ปี 2551', 'Naval Cadet', '62 Pages • Actual Exam Paper', './pdfs/navy-cadet-51.pdf'),
  ('ข้อสอบนายร้อย นายเรือ ปี 2552', 'Naval Cadet', '57 Pages • Actual Exam Paper', './pdfs/navy-cadet-52.pdf'),
  ('ข้อสอบนายร้อย นายเรือ ปี 2553', 'Naval Cadet', '84 Pages • Actual Exam Paper', './pdfs/navy-cadet-53.pdf'),
  ('ข้อสอบนายร้อย นายเรือ ปี 2555', 'Naval Cadet', '25 Pages • Actual Exam Paper', './pdfs/navy-cadet-55.pdf'),
  ('ข้อสอบนายร้อย นายเรือ ปี 2560', 'Naval Cadet', '24 Pages • Actual Exam Paper', './pdfs/navy-cadet-60.pdf'),
  ('ข้อสอบนายร้อย อากาศ ปี 2549', 'Air Force Cadet', '36 Pages • Actual Exam Paper', './pdfs/airforce-cadet-49.pdf'),
  ('ข้อสอบนายร้อย อากาศ ปี 2550', 'Air Force Cadet', '36 Pages • Actual Exam Paper', './pdfs/airforce-cadet-50.pdf'),
  ('ข้อสอบนายร้อย อากาศ ปี 2551', 'Air Force Cadet', '30 Pages • Actual Exam Paper', './pdfs/airforce-cadet-51.pdf'),
  ('ข้อสอบนายร้อย อากาศ ปี 2552', 'Air Force Cadet', '30 Pages • Actual Exam Paper', './pdfs/airforce-cadet-52.pdf'),
  ('ข้อสอบนายร้อย อากาศ ปี 2553', 'Air Force Cadet', '30 Pages • Actual Exam Paper', './pdfs/airforce-cadet-53.pdf'),
  ('ข้อสอบนายร้อย อากาศ ปี 2554', 'Air Force Cadet', '28 Pages • Actual Exam Paper', './pdfs/airforce-cadet-54.pdf'),
  ('ข้อสอบนายร้อย อากาศ ปี 2555', 'Air Force Cadet', '29 Pages • Actual Exam Paper', './pdfs/airforce-cadet-55.pdf');
