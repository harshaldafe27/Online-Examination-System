-- ==========================================================
-- Online Examination System - MySQL Database Schema
-- Run this script in MySQL Workbench, phpMyAdmin, or MySQL CLI
-- ==========================================================

CREATE DATABASE IF NOT EXISTS `exam_system` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `exam_system`;

-- 1. Users Table (Admins and Students)
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(191) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('student', 'admin') NOT NULL DEFAULT 'student',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Exams Table
CREATE TABLE IF NOT EXISTS `exams` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT,
  `category` VARCHAR(100) NOT NULL,
  `duration_minutes` INT NOT NULL DEFAULT 15,
  `pass_percentage` INT NOT NULL DEFAULT 60,
  `questions` JSON NOT NULL, -- Stores array of question objects [{id, text, options, correctOptionIndex, points}]
  `created_by` VARCHAR(191) NOT NULL,
  `is_active` BOOLEAN DEFAULT TRUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Submissions Table (Student Test Results)
CREATE TABLE IF NOT EXISTS `submissions` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `exam_id` VARCHAR(64) NOT NULL,
  `exam_title` VARCHAR(255) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `user_name` VARCHAR(120) NOT NULL,
  `user_email` VARCHAR(191) NOT NULL,
  `answers` JSON NOT NULL, -- Stores array of [{questionId, selectedOptionIndex, isCorrect, pointsAwarded}]
  `total_questions` INT NOT NULL,
  `correct_count` INT NOT NULL,
  `score` INT NOT NULL,
  `total_possible_points` INT NOT NULL,
  `percentage` DECIMAL(5,2) NOT NULL,
  `is_passed` BOOLEAN NOT NULL,
  `time_spent_seconds` INT NOT NULL,
  `submitted_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_exam_id` (`exam_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================================
-- Initial Seed Data
-- ==========================================================

-- Admin Account (Email: admin@exam.com | Password: admin123)
-- bcrypt hash for 'admin123': $2a$10$X8O5T3877g2mZ4Oa7tDcfOFJc8v0mQ1UvPZ6UjVwE9b4I6Y2u5E2u
INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `created_at`)
VALUES 
  ('usr_admin_01', 'System Administrator', 'admin@exam.com', '$2a$10$vI8aWBnW3fID.ZQ4/zo1G.q1l5Qk0p1gZg0Q1j8e6x2WpL6H2kG1i', 'admin', NOW()),
  ('usr_std_01', 'Sophia Chen', 'sophia.chen@example.edu', '$2a$10$vI8aWBnW3fID.ZQ4/zo1G.q1l5Qk0p1gZg0Q1j8e6x2WpL6H2kG1i', 'student', NOW())
ON DUPLICATE KEY UPDATE `email` = VALUES(`email`);
