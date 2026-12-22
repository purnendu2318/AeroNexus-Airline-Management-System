-- Run once in MySQL Workbench as an administrator. Replace the password before running.
CREATE DATABASE IF NOT EXISTS aeronexus CHARACTER SET utf8mb4;
CREATE USER 'aeronexus'@'localhost' IDENTIFIED BY 'REPLACE_WITH_A_PRIVATE_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, REFERENCES ON aeronexus.* TO 'aeronexus'@'localhost';
