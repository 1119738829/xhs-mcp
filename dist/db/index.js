/**
 * @fileoverview Database access layer for xhs-mcp.
 * Provides a singleton XhsDatabase class that composes all repositories.
 * All database operations are synchronous for simplicity and performance.
 * @module db
 */
import Database from 'better-sqlite3';
import { paths, ensureDirectories } from '../core/paths.js';
import { SCHEMA_SQL } from './schema.js';
// Import repositories
import { AccountRepository, ProfileRepository, OperationRepository, PublishedRepository, InteractionRepository, DownloadRepository, ConfigRepository, MyNotesRepository, ExploreRepository, } from './repos/index.js';
/**
 * Database access class for xhs-mcp.
 * Composes all repositories with application-specific methods.
 * Uses WAL mode for better concurrent performance.
 */
export class XhsDatabase {
    db;
    // Repositories
    accounts;
    profiles;
    operations;
    published;
    interactions;
    downloads;
    config;
    myNotes;
    explore;
    /**
     * Create a new database instance.
     * @param dbPath - Path to the SQLite database file
     */
    constructor(dbPath = paths.database) {
        this.db = new Database(dbPath);
        // Enable WAL mode for better write performance
        this.db.pragma('journal_mode = WAL');
        // Enable foreign key constraints
        this.db.pragma('foreign_keys = ON');
        // Initialize repositories
        this.accounts = new AccountRepository(this.db);
        this.profiles = new ProfileRepository(this.db);
        this.operations = new OperationRepository(this.db);
        this.published = new PublishedRepository(this.db);
        this.interactions = new InteractionRepository(this.db);
        this.downloads = new DownloadRepository(this.db);
        this.config = new ConfigRepository(this.db);
        this.myNotes = new MyNotesRepository(this.db);
        this.explore = new ExploreRepository(this.db);
    }
    /**
     * Initialize the database schema
     */
    async init() {
        await ensureDirectories();
        this.db.exec(SCHEMA_SQL);
        // 数据库迁移：添加新列到 account_profiles 表
        this.migrateAccountProfiles();
    }
    /**
     * 迁移 account_profiles 表，添加新字段
     * SQLite 不支持 IF NOT EXISTS，所以需要捕获错误
     */
    migrateAccountProfiles() {
        const migrations = [
            'ALTER TABLE account_profiles ADD COLUMN ip_location TEXT',
            'ALTER TABLE account_profiles ADD COLUMN like_and_collect INTEGER',
            'ALTER TABLE account_profiles ADD COLUMN is_banned BOOLEAN DEFAULT FALSE',
            'ALTER TABLE account_profiles ADD COLUMN ban_code INTEGER',
            'ALTER TABLE account_profiles ADD COLUMN ban_reason TEXT',
        ];
        for (const sql of migrations) {
            try {
                this.db.exec(sql);
            }
            catch (e) {
                // 忽略 "duplicate column name" 错误
                if (!e.message?.includes('duplicate column name')) {
                    throw e;
                }
            }
        }
    }
    /**
     * Close the database connection
     */
    close() {
        this.db.close();
    }
    // ============ Generic Query Methods ============
    /**
     * Execute a SQL statement with parameters
     */
    run(sql, params = []) {
        const stmt = this.db.prepare(sql);
        return stmt.run(...params);
    }
    /**
     * Get a single row from the database
     */
    get(sql, params = []) {
        const stmt = this.db.prepare(sql);
        return stmt.get(...params);
    }
    /**
     * Get all rows from the database
     */
    all(sql, params = []) {
        const stmt = this.db.prepare(sql);
        return stmt.all(...params);
    }
}
// Singleton instance
let dbInstance = null;
/**
 * Get the database instance (singleton)
 * Note: This is synchronous and assumes directories already exist.
 * Use initDatabase() for initial setup.
 */
export function getDatabase() {
    if (!dbInstance) {
        throw new Error('Database not initialized. Call initDatabase() first.');
    }
    return dbInstance;
}
/**
 * Initialize the database
 */
export async function initDatabase() {
    if (!dbInstance) {
        await ensureDirectories();
        dbInstance = new XhsDatabase();
        await dbInstance.init();
    }
    return dbInstance;
}
