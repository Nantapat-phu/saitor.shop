-- =====================================================================
-- database.sql  —  SAITOR
-- สร้างตารางและข้อมูลตัวอย่างทั้งหมดตามลำดับ 1 -> 5 (ไม่มี CREATE DATABASE / USE)
-- วิธีใช้: สร้างฐานข้อมูลก่อน เช่น CREATE DATABASE saitor; แล้ว import ไฟล์นี้ลงฐานข้อมูลนั้น
-- =====================================================================

-- =====================================================================
-- 1) ตาราง Admin + ข้อมูลตัวอย่าง
-- สร้างเป็นตารางแรก เพราะ Account (2), Manage (4), Control (5) อ้างถึง Admin
-- Admin = ตัวบุคคล (email, role) ส่วนข้อมูลล็อกอินอยู่ใน Account
-- =====================================================================

CREATE TABLE IF NOT EXISTS Admin (
  admin_id INT          NOT NULL AUTO_INCREMENT,
  email    VARCHAR(100) NOT NULL,
  role     VARCHAR(30)  NOT NULL,
  CONSTRAINT pk_admin       PRIMARY KEY (admin_id),
  CONSTRAINT uq_admin_email UNIQUE (email),
  CONSTRAINT ck_admin_role  CHECK (role IN ('Super Admin', 'Admin'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- seed: ต้องมี Super Admin อย่างน้อย 1 คน
INSERT IGNORE INTO Admin (admin_id, email, role) VALUES
  (1, 'owner@saitor.com',   'Super Admin'),
  (2, 'staff01@saitor.com', 'Admin'),
  (3, 'staff02@saitor.com', 'Admin'),
  (4, 'staff03@saitor.com', 'Admin');

-- =====================================================================
-- 2) ตาราง Account + Login_log + ข้อมูลตัวอย่าง
-- สร้างหลังตาราง Admin
-- Admin กับ Account เป็น 1:1 (owns): Account.admin_id เป็น UNIQUE
-- =====================================================================

CREATE TABLE IF NOT EXISTS Account (
  account_id     INT          NOT NULL AUTO_INCREMENT,
  username       VARCHAR(50)  NOT NULL,
  password       VARCHAR(255) NOT NULL,                  -- bcrypt hash เท่านั้น
  account_status VARCHAR(20)  NOT NULL DEFAULT 'Active',
  admin_id       INT          NOT NULL,
  CONSTRAINT pk_account          PRIMARY KEY (account_id),
  CONSTRAINT uq_account_username UNIQUE (username),
  CONSTRAINT uq_account_admin    UNIQUE (admin_id),
  CONSTRAINT ck_account_status   CHECK (account_status IN ('Active', 'Suspended')),
  CONSTRAINT fk_account_admin    FOREIGN KEY (admin_id)
    REFERENCES Admin (admin_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Login_log (
  login_log_id    INT         NOT NULL AUTO_INCREMENT,
  account_id      INT         NOT NULL,
  login_datetime  DATETIME    NOT NULL,
  logout_datetime DATETIME    NULL DEFAULT NULL,
  login_status    VARCHAR(20) NOT NULL,
  CONSTRAINT pk_login_log         PRIMARY KEY (login_log_id),
  CONSTRAINT ck_login_status      CHECK (login_status IN ('Success', 'Failed')),
  CONSTRAINT fk_login_log_account FOREIGN KEY (account_id)
    REFERENCES Account (account_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- seed Account: ยังไม่มีรหัสผ่าน ('!' ไม่ใช่ bcrypt hash จึงล็อกอินไม่ได้)
-- ตั้งรหัสเองด้วยคำสั่งในโฟลเดอร์ api:  npm run set-password -- owner "your-password"
INSERT IGNORE INTO Account (account_id, username, password, account_status, admin_id) VALUES
  (1, 'owner',   '!', 'Active',    1),
  (2, 'staff01', '!', 'Active',    2),
  (3, 'staff02', '!', 'Suspended', 3),
  (4, 'staff03', '!', 'Suspended', 4);

-- seed Login_log (Failed ไม่มีเวลา logout)
INSERT IGNORE INTO Login_log (login_log_id, account_id, login_datetime, logout_datetime, login_status) VALUES
  (1, 1, '2026-11-02 09:00:00', '2026-11-02 09:30:00', 'Success'),
  (2, 2, '2026-11-02 10:00:00', NULL,                  'Success'),
  (3, 3, '2026-11-02 11:00:00', NULL,                  'Failed'),
  (4, 4, '2026-11-02 12:00:00', NULL,                  'Failed');

-- =====================================================================
-- 3) ตาราง Product + Image
-- สร้างตารางอย่างเดียว ข้อมูลสินค้าตัวอย่างอยู่ในส่วนที่ 4
-- =====================================================================

CREATE TABLE IF NOT EXISTS Product (
  product_id      VARCHAR(20)   NOT NULL,
  product_name    VARCHAR(150)  NOT NULL,
  category        VARCHAR(50)   NOT NULL,
  brand_name      VARCHAR(100)  NOT NULL,
  description     VARCHAR(500)  NULL,
  `condition`     VARCHAR(10)   NOT NULL,
  rating          DECIMAL(2, 1) NOT NULL,   -- คะแนนที่ทีมประเมิน 0.0-5.0
  color           VARCHAR(30)   NOT NULL,
  size            VARCHAR(20)   NOT NULL,
  price           DECIMAL(9, 2) NOT NULL,
  favorite_status VARCHAR(10)   NOT NULL DEFAULT 'Available',
  product_status  VARCHAR(10)   NOT NULL DEFAULT 'Active',
  CONSTRAINT pk_product                   PRIMARY KEY (product_id),
  CONSTRAINT chk_product_id_format        CHECK (product_id REGEXP '^STR-[0-9]{5}$'),
  CONSTRAINT chk_product_category         CHECK (category IN ('Vintage', 'Streetwear', 'Casual', 'Y2K')),
  CONSTRAINT chk_product_condition        CHECK (`condition` IN ('Like New', 'Good', 'Fair', 'Poor')),
  CONSTRAINT chk_product_size             CHECK (size IN ('XS', 'S', 'M', 'L', 'XL', 'XXL')),
  CONSTRAINT chk_product_rating           CHECK (rating BETWEEN 0.0 AND 5.0),
  CONSTRAINT chk_product_price            CHECK (price > 0),
  CONSTRAINT chk_product_favorite_status  CHECK (favorite_status IN ('Available', 'Favorited')),
  CONSTRAINT chk_product_status           CHECK (product_status IN ('Active', 'Inactive'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Image (
  image_id     VARCHAR(20)  NOT NULL,
  image_link   VARCHAR(255) NOT NULL,
  image_type   VARCHAR(10)  NOT NULL,     -- Primary 1 รูปต่อสินค้า (ตรวจใน API)
  product_id   VARCHAR(20)  NOT NULL,
  image_credit VARCHAR(255) NULL,         -- NULL = รูปของร้านเอง
  CONSTRAINT pk_image          PRIMARY KEY (image_id),
  CONSTRAINT chk_image_type    CHECK (image_type IN ('Primary', 'Secondary')),
  CONSTRAINT fk_image_product  FOREIGN KEY (product_id)
    REFERENCES Product (product_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 4) ตาราง Manage + ข้อมูลสินค้า/รูป/การจัดการ
-- สร้างหลังตาราง Admin และ Product
-- รูปทั้งหมดเป็นของร้าน -> image_credit = NULL
-- rating = คะแนนที่ทีมประเมิน (ตั้งตามสภาพ: Like New 4.8, Good 4.0, Fair 3.0)
-- =====================================================================

CREATE TABLE IF NOT EXISTS Manage (
  manage_added_at    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  manage_last_edited DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  product_id         VARCHAR(20) NOT NULL,
  admin_id           INT         NOT NULL,
  CONSTRAINT pk_manage         PRIMARY KEY (product_id, admin_id),
  CONSTRAINT fk_manage_product FOREIGN KEY (product_id)
    REFERENCES Product (product_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_manage_admin   FOREIGN KEY (admin_id)
    REFERENCES Admin (admin_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- seed Product
INSERT IGNORE INTO Product
  (product_id, product_name, category, product_status, favorite_status, price,
   size, color, brand_name, `condition`, description, rating)
VALUES
  ('STR-00001', 'เสื้อเขียวขี้ม้าตัวเก่า', 'Vintage', 'Active', 'Available', 300.00, 'L', 'Olive', 'No brand', 'Good', 'สภาพดีเหมือนใหม่ ใส่ไม่เกิน 3 ครั้ง', 4.0),
  ('STR-00002', 'เสื้อ Doraemon Friends Forever', 'Vintage', 'Active', 'Available', 280.00, 'L', 'White', 'Uniqlo', 'Good', 'เสื้อสภาพดี มีรอยตรงคอนิดหน่อย ผ่านการซักมาบ่อย', 4.0),
  ('STR-00003', 'เสื้อ Corona Light', 'Vintage', 'Active', 'Available', 799.00, 'XL', 'Light Green', 'Gildan', 'Like New', 'สภาพดี ยังไม่เคยใส่และยังไม่ผ่านการซัก', 4.8),
  ('STR-00004', 'เสื้อ Jujutsu Kaisen', 'Vintage', 'Active', 'Available', 150.00, 'XL', 'Gray', 'Uniqlo', 'Fair', 'สกรีนลอกไปบ้าง สีมีความเฟด ผ่านการซักไปหลายครั้ง', 3.0),
  ('STR-00005', 'รองเท้าแตะ Kito', 'Casual', 'Active', 'Available', 219.00, 'L', 'Dark Blue', 'Kito', 'Fair', 'ผ่านการใช้งานมาทุกวัน ลายรองเท้ามีลอกออกบ้าง', 3.0),
  ('STR-00006', 'กระเป๋าไปมหาวิทยาลัย', 'Casual', 'Active', 'Available', 300.00, 'L', 'Black', 'Adidas', 'Good', 'สกรีนโลโก้มีลอกออกนิดหน่อย ผ่านการใช้งานมาเป็นประจำ', 4.0),
  ('STR-00007', 'เสื้อ Smile', 'Casual', 'Active', 'Available', 100.00, 'XL', 'Blue', 'No brand', 'Like New', 'สภาพเหมือนใหม่ ไม่มีตำหนิ', 4.8),
  ('STR-00008', 'เสื้อเชิ้ตสีดำ', 'Casual', 'Active', 'Available', 199.00, 'XL', 'Black', 'Segovian', 'Like New', 'สภาพดี เหมือนใหม่ ไม่มีตำหนิ', 4.8),
  ('STR-00009', 'Stussy hoodie 8ball', 'Streetwear', 'Active', 'Available', 7500.00, 'M', 'White', 'Stussy', 'Good', 'มีรอยเย็บที่แขน', 4.0),
  ('STR-00010', 'เสื้อยืดสีเขียว', 'Casual', 'Active', 'Available', 150.00, 'L', 'Green', 'No brand', 'Fair', NULL, 3.0),
  ('STR-00011', 'CC Disney', 'Streetwear', 'Active', 'Available', 650.00, 'L', 'Gray', 'CC DOUBLE O', 'Good', 'คุณภาพดีเยี่ยม', 4.0);

-- seed Image (ภาพวาดแทนรูปจริง 1 รูปต่อสินค้า อยู่ใน frontend/images/products)
INSERT IGNORE INTO Image (image_id, image_link, image_type, product_id, image_credit) VALUES
  ('IMG-00001', 'http://localhost:3000/images/products/str-00001.svg', 'Primary', 'STR-00001', NULL),
  ('IMG-00002', 'http://localhost:3000/images/products/str-00002.svg', 'Primary', 'STR-00002', NULL),
  ('IMG-00003', 'http://localhost:3000/images/products/str-00003.svg', 'Primary', 'STR-00003', NULL),
  ('IMG-00004', 'http://localhost:3000/images/products/str-00004.svg', 'Primary', 'STR-00004', NULL),
  ('IMG-00005', 'http://localhost:3000/images/products/str-00005.svg', 'Primary', 'STR-00005', NULL),
  ('IMG-00006', 'http://localhost:3000/images/products/str-00006.svg', 'Primary', 'STR-00006', NULL),
  ('IMG-00007', 'http://localhost:3000/images/products/str-00007.svg', 'Primary', 'STR-00007', NULL),
  ('IMG-00008', 'http://localhost:3000/images/products/str-00008.svg', 'Primary', 'STR-00008', NULL),
  ('IMG-00009', 'http://localhost:3000/images/products/str-00009.svg', 'Primary', 'STR-00009', NULL),
  ('IMG-00010', 'http://localhost:3000/images/products/str-00010.svg', 'Primary', 'STR-00010', NULL),
  ('IMG-00011', 'http://localhost:3000/images/products/str-00011.svg', 'Primary', 'STR-00011', NULL);

-- seed Manage (owner เป็นคนเพิ่มสินค้าทั้งหมด)
INSERT IGNORE INTO Manage (product_id, admin_id, manage_added_at, manage_last_edited) VALUES
  ('STR-00001', 1, '2026-11-03 09:00:00', '2026-11-03 09:00:00'),
  ('STR-00002', 1, '2026-11-03 09:00:00', '2026-11-03 09:00:00'),
  ('STR-00003', 1, '2026-11-03 09:00:00', '2026-11-03 09:00:00'),
  ('STR-00004', 1, '2026-11-03 09:00:00', '2026-11-03 09:00:00'),
  ('STR-00005', 1, '2026-11-03 09:00:00', '2026-11-03 09:00:00'),
  ('STR-00006', 1, '2026-11-03 09:00:00', '2026-11-03 09:00:00'),
  ('STR-00007', 1, '2026-11-03 09:00:00', '2026-11-03 09:00:00'),
  ('STR-00008', 1, '2026-11-03 09:00:00', '2026-11-03 09:00:00'),
  ('STR-00009', 1, '2026-11-03 09:00:00', '2026-11-03 09:00:00'),
  ('STR-00010', 1, '2026-11-03 09:00:00', '2026-11-03 09:00:00'),
  ('STR-00011', 1, '2026-11-03 09:00:00', '2026-11-03 09:00:00');

-- =====================================================================
-- 5) ตาราง Control + ข้อมูลตัวอย่าง
-- สร้างหลังตาราง Admin และ Account
-- Control = ประวัติว่า Admin คนไหนเพิ่ม/แก้บัญชีไหน (M:N, 0..N ทั้งสองฝั่ง)
-- =====================================================================

CREATE TABLE IF NOT EXISTS Control (
  control_added_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  control_last_edited DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  admin_id            INT      NOT NULL,
  account_id          INT      NOT NULL,
  CONSTRAINT pk_control         PRIMARY KEY (admin_id, account_id),
  INDEX idx_control_account (account_id),
  CONSTRAINT fk_control_admin   FOREIGN KEY (admin_id)
    REFERENCES Admin (admin_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_control_account FOREIGN KEY (account_id)
    REFERENCES Account (account_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO Control (admin_id, account_id, control_added_at, control_last_edited) VALUES
  (1, 2, '2026-10-01 09:00:00', '2026-10-01 09:00:00'),   -- owner เพิ่ม staff01
  (1, 3, '2026-10-01 09:10:00', '2026-10-15 14:00:00'),   -- owner เพิ่ม staff02 แล้วแก้เป็น Suspended
  (2, 3, '2026-10-05 10:00:00', '2026-10-05 10:00:00'),   -- staff01 แก้ staff02 ด้วย (M:N)
  (1, 4, '2026-10-02 11:00:00', '2026-10-20 15:30:00');   -- owner เพิ่ม staff03 แล้วแก้เป็น Suspended
