-- ─────────────────────────────────────────────────────────────
-- KG's Computer Services — MySQL schema
-- Run with:  npm run migrate
-- (idempotent: uses CREATE TABLE IF NOT EXISTS)
-- ─────────────────────────────────────────────────────────────

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ── Service catalogue ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS services (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  slug          VARCHAR(120) UNIQUE NOT NULL,
  name          VARCHAR(200) NOT NULL,
  category      VARCHAR(80)  NOT NULL,
  description   TEXT,
  price         DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  unit          VARCHAR(40)  NOT NULL DEFAULT 'each',
  is_course     TINYINT(1)   NOT NULL DEFAULT 0,
  active        TINYINT(1)   NOT NULL DEFAULT 1,
  display_order INT          NOT NULL DEFAULT 0,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_category (category),
  INDEX idx_active (active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Users (customers/students) ───────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  full_name       VARCHAR(150) NOT NULL,
  email           VARCHAR(190) NOT NULL UNIQUE,
  phone           VARCHAR(30)  NOT NULL,
  password_hash   VARCHAR(255) NOT NULL,
  otp_code        VARCHAR(128) DEFAULT NULL,
  otp_expires_at  DATETIME     DEFAULT NULL,
  is_verified     TINYINT(1)   NOT NULL DEFAULT 0,
  reset_token     VARCHAR(255) DEFAULT NULL,
  reset_expires_at DATETIME    DEFAULT NULL,
  role            ENUM('customer','admin') NOT NULL DEFAULT 'customer',
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Orders (payments / purchases) ────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  order_number    VARCHAR(20)  UNIQUE NOT NULL,
  user_id         INT NOT NULL,
  status          ENUM('pending','paid','processing','completed','cancelled','refunded')
                  NOT NULL DEFAULT 'pending',
  subtotal        DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total           DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  currency        VARCHAR(8)   NOT NULL DEFAULT 'ZAR',
  customer_name   VARCHAR(150),
  customer_email  VARCHAR(190),
  customer_phone  VARCHAR(30),
  paypal_order_id   VARCHAR(64) DEFAULT NULL,
  paypal_capture_id VARCHAR(64) DEFAULT NULL,
  paypal_verified   TINYINT(1)  NOT NULL DEFAULT 0,
  proof_emailed     TINYINT(1)  NOT NULL DEFAULT 0,
  proof_sms_sent    TINYINT(1)  NOT NULL DEFAULT 0,
  notes             TEXT,
  paid_at           DATETIME DEFAULT NULL,
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_status (status),
  INDEX idx_order_number (order_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Order line items ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_items (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  order_id      INT NOT NULL,
  service_id    INT DEFAULT NULL,
  name          VARCHAR(200) NOT NULL,
  description   TEXT,
  unit_price    DECIMAL(10,2) NOT NULL,
  quantity      INT NOT NULL DEFAULT 1,
  line_total    DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_items_order   FOREIGN KEY (order_id)   REFERENCES orders(id)   ON DELETE CASCADE,
  CONSTRAINT fk_items_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL,
  INDEX idx_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Certificates (issued for completed courses) ──────────────
CREATE TABLE IF NOT EXISTS certificates (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  certificate_number VARCHAR(40) UNIQUE NOT NULL,
  order_id          INT NOT NULL,
  user_id           INT NOT NULL,
  student_name      VARCHAR(150) NOT NULL,
  course_name       VARCHAR(200) NOT NULL,
  verification_code VARCHAR(64)  NOT NULL,
  issued_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cert_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_cert_user  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
  INDEX idx_verify (verification_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Appointments (10-digit booking code) ─────────────────────
CREATE TABLE IF NOT EXISTS appointments (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  booking_code    CHAR(10) UNIQUE NOT NULL,
  user_id         INT DEFAULT NULL,
  full_name       VARCHAR(150) NOT NULL,
  email           VARCHAR(190) NOT NULL,
  phone           VARCHAR(30)  NOT NULL,
  service_id      INT DEFAULT NULL,
  service_name    VARCHAR(200),
  preferred_date  DATE NOT NULL,
  preferred_time  TIME NOT NULL,
  location        VARCHAR(120) NOT NULL DEFAULT 'On-site or Online',
  notes           TEXT,
  status          ENUM('requested','confirmed','completed','cancelled')
                  NOT NULL DEFAULT 'requested',
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_appt_user    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE SET NULL,
  CONSTRAINT fk_appt_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL,
  INDEX idx_code (booking_code),
  INDEX idx_date (preferred_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Enquiries / support tickets ──────────────────────────────
CREATE TABLE IF NOT EXISTS enquiries (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  ticket_number VARCHAR(20) UNIQUE NOT NULL,
  user_id       INT DEFAULT NULL,
  full_name     VARCHAR(150) DEFAULT NULL,
  email         VARCHAR(190) DEFAULT NULL,
  phone         VARCHAR(30)  DEFAULT NULL,
  subject       VARCHAR(200),
  status        ENUM('open','awaiting_human','resolved','closed') NOT NULL DEFAULT 'open',
  channel       ENUM('ai','human','email') NOT NULL DEFAULT 'ai',
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_enq_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_ticket (ticket_number),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Chat messages within an enquiry ──────────────────────────
CREATE TABLE IF NOT EXISTS enquiry_messages (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  enquiry_id  INT NOT NULL,
  sender      ENUM('customer','ai','agent') NOT NULL,
  message     TEXT NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_msg_enquiry FOREIGN KEY (enquiry_id) REFERENCES enquiries(id) ON DELETE CASCADE,
  INDEX idx_enquiry (enquiry_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- Helpful view: order progress for the tracking page
CREATE OR REPLACE VIEW v_order_tracking AS
SELECT
  o.order_number,
  o.status,
  o.total,
  o.currency,
  o.customer_name,
  o.created_at,
  o.paid_at,
  o.paypal_verified,
  (SELECT GROUP_CONCAT(name SEPARATOR ', ') FROM order_items WHERE order_id = o.id) AS items
FROM orders o;
