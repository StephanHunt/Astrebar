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
  ('กฎหมาย 1 66', 'Law & Police Act', '6 Pages • Exam Paper', './pdfs/police-exam-01.pdf'),
  ('กฎหมาย กย65', 'Law & Police Act', '3 Pages • Exam Paper', './pdfs/police-exam-02.pdf'),
  ('กฎหมายสอบนายสิบตำรวจ', 'Law & Police Act', '4 Pages • Exam Paper', './pdfs/police-exam-03.pdf'),
  ('ข้อสอบ พฐ 63', 'General Ability', '6 Pages • Actual Exam Paper', './pdfs/police-exam-04.pdf'),
  ('ข้อสอบกฎหมาย ปป เมษา67', 'Law & Police Act', '4 Pages • Exam Paper', './pdfs/police-exam-05.pdf'),
  ('ข้อสอบคณิต ติว 6 ตค 65', 'General Ability', '5 Pages • Intensive Drill', './pdfs/police-exam-06.pdf'),
  ('ข้อสอบจริงนายสิบตำรวจ 2', 'General Ability', '8 Pages • Actual Exam Paper', './pdfs/police-exam-07.pdf'),
  ('ข้อสอบจริงนายสิบตำรวจ', 'General Ability', '3 Pages • Actual Exam Paper', './pdfs/police-exam-08.pdf'),
  ('ข้อสอบจริงนายสิบตำรวจปี62 เรื่องร้อยละอัตราส่วน', 'General Ability', '3 Pages • Actual Exam Paper', './pdfs/police-exam-09.pdf'),
  ('ข้อสอบจำนายสิบตำรวจ พค 62', 'General Ability', '7 Pages • Exam Paper', './pdfs/police-exam-10.pdf'),
  ('ข้อสอบตำรวจพลร่ม', 'General Ability', '5 Pages • Exam Paper', './pdfs/police-exam-11.pdf'),
  ('ข้อสอบนายสอบตำรวจ 3', 'General Ability', '7 Pages • Exam Paper', './pdfs/police-exam-12.pdf'),
  ('ข้อสอบนายสิบ(ไม่มีเฉลย)', 'General Ability', '1 Pages • Exam Paper', './pdfs/police-exam-13.pdf'),
  ('ข้อสอบนายสิบตำรวจ พิสูจน์หลักฐาน รอบ6ธค64pdf', 'General Ability', '10 Pages • Comprehensive Set', './pdfs/police-exam-14.pdf'),
  ('ข้อสอบปราบปราม สำเนา', 'General Ability', '4 Pages • Exam Paper', './pdfs/police-exam-15.pdf'),
  ('ข้อสอบสายปราบปราม เรื่องเซต', 'General Ability', '6 Pages • Exam Paper', './pdfs/police-exam-16.pdf'),
  ('คณิต 1 66', 'General Ability', '4 Pages • Exam Paper', './pdfs/police-exam-17.pdf'),
  ('คณิต 2 66', 'General Ability', '5 Pages • Exam Paper', './pdfs/police-exam-18.pdf'),
  ('คณิต 3 66', 'General Ability', '4 Pages • Exam Paper', './pdfs/police-exam-19.pdf'),
  ('ความรู้ความสามารถทั่วไ1', 'General Ability', '4 Pages • Exam Paper', './pdfs/police-exam-20.pdf'),
  ('ความรู้ความสามารถทั่วไป ชุด 2', 'General Ability', '3 Pages • Exam Paper', './pdfs/police-exam-21.pdf'),
  ('ความรู้ความสามารถทั่วไป ชุดที่ 1', 'General Ability', '2 Pages • Exam Paper', './pdfs/police-exam-22.pdf'),
  ('คอม 1 66', 'Thai & IT', '4 Pages • Exam Paper', './pdfs/police-exam-23.pdf'),
  ('คอมพิวเตอร์และเทคโนโลยี', 'Thai & IT', '4 Pages • Exam Paper', './pdfs/police-exam-24.pdf'),
  ('ชีทติวสังคม 14.11.63', 'Thai & IT', '5 Pages • Intensive Drill', './pdfs/police-exam-25.pdf'),
  ('ติว 28 ตค', 'General Ability', '3 Pages • Intensive Drill', './pdfs/police-exam-26.pdf'),
  ('ติวคณิต 7 วัน 7ep', 'General Ability', '16 Pages • Comprehensive Set', './pdfs/police-exam-27.pdf'),
  ('ติวสอบภาษาไทย', 'Thai & IT', '14 Pages • Comprehensive Set', './pdfs/police-exam-28.pdf'),
  ('ทั่วไป 1 67', 'General Ability', '4 Pages • Exam Paper', './pdfs/police-exam-29.pdf'),
  ('ปูพื้นฐานเศษส่วน สมการ', 'General Ability', '4 Pages • Exam Paper', './pdfs/police-exam-30.pdf'),
  ('สถิติ นายสิบตำรวจ', 'General Ability', '3 Pages • Exam Paper', './pdfs/police-exam-31.pdf'),
  ('สมการ', 'General Ability', '4 Pages • Exam Paper', './pdfs/police-exam-32.pdf'),
  ('สมการกำลังสอง', 'General Ability', '3 Pages • Exam Paper', './pdfs/police-exam-33.pdf'),
  ('สมัครสอบตำรวจ', 'General Ability', '15 Pages • Comprehensive Set', './pdfs/police-exam-34.pdf'),
  ('สังตคม 1 66', 'General Ability', '4 Pages • Exam Paper', './pdfs/police-exam-35.pdf'),
  ('อังกฤษ 1 67', 'English', '15 Pages • Comprehensive Set', './pdfs/police-exam-36.pdf'),
  ('เซต', 'General Ability', '2 Pages • Exam Paper', './pdfs/police-exam-37.pdf'),
  ('เทคโนโลยีและคอมพิวเตอร์', 'Thai & IT', '3 Pages • Exam Paper', './pdfs/police-exam-38.pdf'),
  ('แนวข้อสอบกฎหมาย นายสิบตำรวจ ชุด 2', 'Law & Police Act', '4 Pages • Exam Paper', './pdfs/police-exam-39.pdf'),
  ('แนวข้อสอบกฎหมาย นายสิบตำรวจ ชุด 3', 'Law & Police Act', '4 Pages • Exam Paper', './pdfs/police-exam-40.pdf'),
  ('แนวข้อสอบนายสิบตำรวจ กฎหมาย ชุดที่ 1', 'Law & Police Act', '4 Pages • Exam Paper', './pdfs/police-exam-41.pdf'),
  ('แนวข้อสอบวิชากฎหมาย', 'Law & Police Act', '3 Pages • Exam Paper', './pdfs/police-exam-42.pdf'),
  ('แนวข้อสอบสังคมนายสิบตำรวจ ชุด 1', 'Thai & IT', '6 Pages • Exam Paper', './pdfs/police-exam-43.pdf'),
  ('แนวข้อสอบสังคมนายสิบตำรวจ ชุดที่ 2', 'Thai & IT', '6 Pages • Exam Paper', './pdfs/police-exam-44.pdf'),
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
