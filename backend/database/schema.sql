-- ============================================================================
-- EcoLedger: Smart E-Waste Lifecycle & Disposal Management System
-- Database Schema: Normalized to Boyce-Codd Normal Form (BCNF)
-- Target DBMS: MySQL 8.0+
-- ============================================================================

CREATE DATABASE IF NOT EXISTS ecoledger CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ecoledger;

-- ----------------------------------------------------------------------------
-- 1. DEPARTMENT
-- Functional Dependencies: dept_id -> {dept_name, building, contact_person, contact_email, created_at}
-- Candidate Key: dept_id, dept_name (Unique)
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS departments (
    dept_id VARCHAR(32) PRIMARY KEY,
    dept_name VARCHAR(128) NOT NULL UNIQUE,
    building VARCHAR(128) NOT NULL,
    contact_person VARCHAR(128) NOT NULL,
    contact_email VARCHAR(128) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. DEVICE_TYPE
-- Functional Dependencies: type_id -> {category, typical_lifespan_years, hazard_class, description}
-- Candidate Key: type_id, category (Unique)
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS device_types (
    type_id VARCHAR(32) PRIMARY KEY,
    category VARCHAR(64) NOT NULL UNIQUE,
    typical_lifespan_years DECIMAL(4,1) NOT NULL,
    hazard_class VARCHAR(64) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. USERS (Authentication & Role-Based Access Control)
-- Functional Dependencies: user_id -> {username, email, password_hash, role, full_name, is_active, created_at}
-- Candidate Keys: user_id, username, email
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    user_id VARCHAR(32) PRIMARY KEY,
    username VARCHAR(64) NOT NULL UNIQUE,
    email VARCHAR(128) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ADMIN', 'TECHNICIAN', 'VIEWER') NOT NULL DEFAULT 'VIEWER',
    full_name VARCHAR(128) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. TECHNICIAN
-- Functional Dependencies: technician_id -> {user_id, dept_id, name, specialization, contact_info, created_at}
-- Candidate Keys: technician_id, user_id
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS technicians (
    technician_id VARCHAR(32) PRIMARY KEY,
    user_id VARCHAR(32) NOT NULL UNIQUE,
    dept_id VARCHAR(32) NOT NULL,
    name VARCHAR(128) NOT NULL,
    specialization VARCHAR(128) NOT NULL,
    contact_info VARCHAR(128) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (dept_id) REFERENCES departments(dept_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. DEVICE (Central Physical Inventory)
-- Functional Dependencies: device_id -> {serial_number, brand, model, purchase_date, dept_id, type_id, current_status, condition_score, estimated_value, hazardous, qr_code, created_at, updated_at}
-- Candidate Key: device_id
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS devices (
    device_id VARCHAR(32) PRIMARY KEY,
    serial_number VARCHAR(128) NOT NULL,
    brand VARCHAR(64) NOT NULL,
    model VARCHAR(128) NOT NULL,
    purchase_date DATE,
    dept_id VARCHAR(32) NOT NULL,
    type_id VARCHAR(32) NOT NULL,
    current_status ENUM(
        'REGISTERED',
        'COLLECTED',
        'INSPECTED',
        'UNDER_REPAIR',
        'REPAIRED',
        'READY_FOR_DISPOSAL',
        'DONATED',
        'RECYCLED',
        'SPECIAL_DISPOSAL'
    ) NOT NULL DEFAULT 'REGISTERED',
    condition_score INT NOT NULL DEFAULT 5, -- Scale 1 to 10
    estimated_value DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    hazardous BOOLEAN NOT NULL DEFAULT FALSE,
    qr_code TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (dept_id) REFERENCES departments(dept_id) ON DELETE RESTRICT,
    FOREIGN KEY (type_id) REFERENCES device_types(type_id) ON DELETE RESTRICT,
    INDEX idx_device_status (current_status),
    INDEX idx_device_dept (dept_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 6. COLLECTION (Entry intake event)
-- Functional Dependencies: collection_id -> {device_id, collection_date, collected_by, location, initial_condition, remarks, created_at}
-- Candidate Keys: collection_id, device_id (1:1 with device intake)
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS collections (
    collection_id VARCHAR(32) PRIMARY KEY,
    device_id VARCHAR(32) NOT NULL UNIQUE,
    collection_date DATE NOT NULL,
    collected_by VARCHAR(128) NOT NULL,
    location VARCHAR(128) NOT NULL,
    initial_condition VARCHAR(64) NOT NULL,
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(device_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 7. INSPECTION_LOG
-- Functional Dependencies: inspection_id -> {device_id, technician_id, inspection_date, overall_condition, physical_condition, functional_condition, battery_health_pct, estimated_repair_cost, estimated_current_value, repair_cost_ratio, remarks, created_at}
-- Candidate Key: inspection_id
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inspection_logs (
    inspection_id VARCHAR(32) PRIMARY KEY,
    device_id VARCHAR(32) NOT NULL,
    technician_id VARCHAR(32) NOT NULL,
    inspection_date DATE NOT NULL,
    overall_condition VARCHAR(64) NOT NULL,
    physical_condition VARCHAR(64) NOT NULL,
    functional_condition VARCHAR(64) NOT NULL,
    battery_health_pct INT DEFAULT NULL,
    estimated_repair_cost DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    estimated_current_value DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    repair_cost_ratio DECIMAL(5,4) NOT NULL DEFAULT 0.0000,
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(device_id) ON DELETE CASCADE,
    FOREIGN KEY (technician_id) REFERENCES technicians(technician_id) ON DELETE RESTRICT,
    INDEX idx_insp_device (device_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 8. REPAIR_JOB
-- Functional Dependencies: repair_id -> {device_id, technician_id, problem_description, parts_replaced, repair_cost, post_condition, status, start_date, completion_date, remarks, created_at}
-- Candidate Key: repair_id
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS repair_jobs (
    repair_id VARCHAR(32) PRIMARY KEY,
    device_id VARCHAR(32) NOT NULL,
    technician_id VARCHAR(32) NOT NULL,
    problem_description TEXT NOT NULL,
    parts_replaced TEXT,
    repair_cost DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    post_condition VARCHAR(64),
    status ENUM('PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    start_date DATE NOT NULL,
    completion_date DATE,
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(device_id) ON DELETE CASCADE,
    FOREIGN KEY (technician_id) REFERENCES technicians(technician_id) ON DELETE RESTRICT,
    INDEX idx_repair_device (device_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 9. TRANSFER (Custody and Physical Location Movement)
-- Functional Dependencies: transfer_id -> {device_id, from_location, to_location, handled_by, transfer_date, reason, created_at}
-- Candidate Key: transfer_id
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS transfers (
    transfer_id VARCHAR(32) PRIMARY KEY,
    device_id VARCHAR(32) NOT NULL,
    from_location VARCHAR(128) NOT NULL,
    to_location VARCHAR(128) NOT NULL,
    handled_by VARCHAR(128) NOT NULL,
    transfer_date DATE NOT NULL,
    reason TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(device_id) ON DELETE CASCADE,
    INDEX idx_transfer_device (device_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 10. RECOMMENDATION (Explainable Smart Disposal Recommendation)
-- Functional Dependencies: reco_id -> {device_id, inspection_id, recommendation_type, confidence_score, repair_cost_ratio, reasoning, generated_at}
-- Candidate Key: reco_id
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS recommendations (
    reco_id VARCHAR(32) PRIMARY KEY,
    device_id VARCHAR(32) NOT NULL,
    inspection_id VARCHAR(32) NOT NULL,
    recommendation_type ENUM('REUSE', 'REPAIR', 'REFURBISH', 'DONATE', 'RECYCLE', 'SPECIAL DISPOSAL') NOT NULL,
    confidence_score DECIMAL(5,2) NOT NULL, -- e.g. 95.00%
    repair_cost_ratio DECIMAL(5,4) NOT NULL,
    reasoning TEXT NOT NULL,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(device_id) ON DELETE CASCADE,
    FOREIGN KEY (inspection_id) REFERENCES inspection_logs(inspection_id) ON DELETE CASCADE,
    INDEX idx_reco_device (device_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 11. RECYCLER (Authorized E-Waste Processing Partners)
-- Functional Dependencies: recycler_id -> {name, organization, contact_info, license_number, authorized_waste_classes, address, is_active, created_at}
-- Candidate Keys: recycler_id, license_number (Unique)
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS recyclers (
    recycler_id VARCHAR(32) PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    organization VARCHAR(128) NOT NULL,
    contact_info VARCHAR(128) NOT NULL,
    license_number VARCHAR(128) NOT NULL UNIQUE,
    authorized_waste_classes VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 12. DONATION (Final Terminal State: Community Handover)
-- Functional Dependencies: donation_id -> {device_id, recipient_organization, contact_info, handover_by, donation_date, condition_at_donation, remarks, created_at}
-- Candidate Keys: donation_id, device_id (Unique terminal state per device)
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS donations (
    donation_id VARCHAR(32) PRIMARY KEY,
    device_id VARCHAR(32) NOT NULL UNIQUE,
    recipient_organization VARCHAR(128) NOT NULL,
    contact_info VARCHAR(128) NOT NULL,
    handover_by VARCHAR(128) NOT NULL,
    donation_date DATE NOT NULL,
    condition_at_donation VARCHAR(64) NOT NULL,
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(device_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 13. DISPOSAL (Final Terminal State: Certified E-Waste Recycling or Special Disposal)
-- Functional Dependencies: disposal_id -> {device_id, recycler_id, method, disposal_date, certificate_hash, on_chain_tx_hash, remarks, created_at}
-- Candidate Keys: disposal_id, device_id (Unique terminal state per device)
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS disposals (
    disposal_id VARCHAR(32) PRIMARY KEY,
    device_id VARCHAR(32) NOT NULL UNIQUE,
    recycler_id VARCHAR(32) NOT NULL,
    method VARCHAR(128) NOT NULL,
    disposal_date DATE NOT NULL,
    certificate_hash VARCHAR(128),
    on_chain_tx_hash VARCHAR(128),
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(device_id) ON DELETE CASCADE,
    FOREIGN KEY (recycler_id) REFERENCES recyclers(recycler_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 14. LIFECYCLE_EVENT (Append-Only Chronological Event Audit Trail)
-- Functional Dependencies: event_id -> {device_id, event_type, from_status, to_status, performed_by, timestamp, details, metadata_hash}
-- Candidate Key: event_id
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lifecycle_events (
    event_id VARCHAR(32) PRIMARY KEY,
    device_id VARCHAR(32) NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    from_status VARCHAR(64) NOT NULL,
    to_status VARCHAR(64) NOT NULL,
    performed_by VARCHAR(128) NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    details TEXT,
    metadata_hash VARCHAR(128),
    FOREIGN KEY (device_id) REFERENCES devices(device_id) ON DELETE CASCADE,
    INDEX idx_event_device (device_id),
    INDEX idx_event_timestamp (timestamp)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 15. DISPOSAL_CERTIFICATE (Anchored Cryptographic Certificate Metadata)
-- Functional Dependencies: certificate_id -> {disposal_id, certificate_number, certificate_hash, on_chain_tx_hash, block_number, contract_address, verification_status, issued_at}
-- Candidate Keys: certificate_id, certificate_number (Unique), disposal_id (Unique), certificate_hash (Unique)
-- Normal Form: BCNF
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS disposal_certificates (
    certificate_id VARCHAR(32) PRIMARY KEY,
    disposal_id VARCHAR(32) NOT NULL UNIQUE,
    certificate_number VARCHAR(64) NOT NULL UNIQUE,
    certificate_hash VARCHAR(128) NOT NULL UNIQUE,
    on_chain_tx_hash VARCHAR(128),
    block_number INT,
    contract_address VARCHAR(128),
    verification_status ENUM('PENDING', 'ANCHORED', 'VERIFIED', 'REVOKED') NOT NULL DEFAULT 'PENDING',
    issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (disposal_id) REFERENCES disposals(disposal_id) ON DELETE CASCADE
) ENGINE=InnoDB;
