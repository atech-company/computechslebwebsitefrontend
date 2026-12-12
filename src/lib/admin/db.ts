import "server-only";

import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";
import { getServerEnv } from "@/lib/env";
import { hashPassword } from "@/lib/auth/crypto";

let pool: Pool | null = null;
let migration: Promise<void> | null = null;

export function adminDatabaseConfigured() {
  return Boolean(getServerEnv().ADMIN_DATABASE_URL);
}


export function getAdminDb(): Pool {
  const url = getServerEnv().ADMIN_DATABASE_URL;

  if (!url) {
    throw new Error("The custom dashboard database is not configured.");
  }

  if (!pool) {
    const config = new URL(url);

    const useSSL = process.env.ADMIN_DATABASE_SSL === "true";
    const ca = process.env.ADMIN_DATABASE_SSL_CA;

    pool = mysql.createPool({
      host: config.hostname,
      port: Number(config.port || 3306),
      user: decodeURIComponent(config.username),
      password: decodeURIComponent(config.password),
      database: decodeURIComponent(config.pathname.slice(1)),

      connectionLimit: 8,
      charset: "utf8mb4",
      waitForConnections: true,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
      connectTimeout: 15000,

      ssl: useSSL
        ? {
            rejectUnauthorized: true,
            verifyIdentity: true,
            ...(ca ? { ca: ca.replace(/\\n/g, "\n") } : {}),
          }
        : undefined,
    });
  }

  return pool;
}


export async function ensureAdminSchema() {
  if (!migration) {
    migration = (async () => {
      const db = getAdminDb();
      await db.query(`CREATE TABLE IF NOT EXISTS admin_users (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(190) NOT NULL UNIQUE,
        display_name VARCHAR(120) NOT NULL,
        role ENUM('owner','manager','editor','fulfillment','marketing','developer') NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await db.query(`CREATE TABLE IF NOT EXISTS admin_pages (
        id CHAR(36) NOT NULL PRIMARY KEY,
        slug VARCHAR(160) NOT NULL,
        locale VARCHAR(8) NOT NULL,
        title VARCHAR(180) NOT NULL,
        seo_description VARCHAR(320) NOT NULL DEFAULT '',
        status ENUM('draft','published') NOT NULL DEFAULT 'draft',
        blocks JSON NOT NULL,
        version INT UNSIGNED NOT NULL DEFAULT 1,
        published_at DATETIME NULL,
        updated_by BIGINT UNSIGNED NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY admin_pages_slug_locale (slug, locale)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await db.query(`CREATE TABLE IF NOT EXISTS admin_page_revisions (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        page_id CHAR(36) NOT NULL,
        version INT UNSIGNED NOT NULL,
        title VARCHAR(180) NOT NULL,
        seo_description VARCHAR(320) NOT NULL DEFAULT '',
        blocks JSON NOT NULL,
        created_by BIGINT UNSIGNED NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY admin_page_revisions_page (page_id, version)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await db.query(`CREATE TABLE IF NOT EXISTS admin_audit_events (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        actor_id BIGINT UNSIGNED NULL,
        action_name VARCHAR(120) NOT NULL,
        target_type VARCHAR(80) NOT NULL,
        target_id VARCHAR(190) NOT NULL,
        metadata JSON NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY admin_audit_events_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await db.query("ALTER TABLE admin_users MODIFY COLUMN role ENUM('owner','manager','editor','fulfillment','marketing','developer') NOT NULL");
      await db.query(`CREATE TABLE IF NOT EXISTS admin_documents (
        id CHAR(36) NOT NULL PRIMARY KEY,
        kind VARCHAR(40) NOT NULL,
        doc_key VARCHAR(160) NOT NULL,
        title VARCHAR(180) NOT NULL DEFAULT '',
        status VARCHAR(32) NOT NULL DEFAULT 'draft',
        body JSON NOT NULL,
        version INT UNSIGNED NOT NULL DEFAULT 1,
        updated_by BIGINT UNSIGNED NULL,
        published_at DATETIME NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY admin_documents_kind_key (kind, doc_key)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await db.query(`CREATE TABLE IF NOT EXISTS admin_document_revisions (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        document_id CHAR(36) NOT NULL,
        version INT UNSIGNED NOT NULL,
        title VARCHAR(180) NOT NULL,
        status VARCHAR(32) NOT NULL,
        body JSON NOT NULL,
        created_by BIGINT UNSIGNED NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY admin_document_revisions_doc (document_id, version)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await db.query(`CREATE TABLE IF NOT EXISTS admin_store_control (
        id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
        settings_json JSON NOT NULL,
        updated_by BIGINT UNSIGNED NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await db.query(`CREATE TABLE IF NOT EXISTS admin_catalog_products (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        slug VARCHAR(190) NOT NULL UNIQUE,
        name VARCHAR(190) NOT NULL,
        sku VARCHAR(120) NULL UNIQUE,
        status VARCHAR(24) NOT NULL DEFAULT 'draft',
        regular_price DECIMAL(14,2) NOT NULL DEFAULT 0,
        sale_price DECIMAL(14,2) NULL,
        stock_quantity INT NULL,
        stock_status VARCHAR(24) NOT NULL DEFAULT 'outofstock',
        product_json JSON NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        KEY admin_catalog_products_status (status),
        KEY admin_catalog_products_name (name)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await seedOwner();
    })();
  }
  return migration;
}

async function seedOwner() {
  const env = getServerEnv();
  if (!env.ADMIN_OWNER_EMAIL || !env.ADMIN_OWNER_PASSWORD) return;
  const db = getAdminDb();
  const [rows] = await db.query<Array<RowDataPacket & { total: number }>>("SELECT COUNT(*) AS total FROM admin_users WHERE role = 'owner'");
  if (Number(rows[0]?.total || 0) > 0) return;
  await db.execute(
    "INSERT INTO admin_users (email, display_name, role, password_hash) VALUES (?, ?, 'owner', ?)",
    [env.ADMIN_OWNER_EMAIL.toLowerCase(), "Store owner", hashPassword(env.ADMIN_OWNER_PASSWORD)],
  );
}
