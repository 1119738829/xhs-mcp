/**
 * @fileoverview Account repository for database operations.
 * @module db/repos/accounts
 */
import { randomUUID } from 'crypto';
/**
 * Account repository - manages account CRUD operations
 */
export class AccountRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    /**
     * Create a new account
     */
    create(name, proxy) {
        const id = randomUUID();
        const now = new Date().toISOString();
        const stmt = this.db.prepare(`
      INSERT INTO accounts (id, name, proxy, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `);
        stmt.run(id, name, proxy || null, now, now);
        return {
            id,
            name,
            proxy,
            status: 'active',
            createdAt: new Date(now),
            updatedAt: new Date(now),
        };
    }
    /**
     * Get account by ID
     */
    findById(id) {
        const stmt = this.db.prepare('SELECT * FROM accounts WHERE id = ?');
        const row = stmt.get(id);
        return row ? this.rowToAccount(row) : null;
    }
    /**
     * Get account by name
     */
    findByName(name) {
        const stmt = this.db.prepare('SELECT * FROM accounts WHERE name = ?');
        const row = stmt.get(name);
        return row ? this.rowToAccount(row) : null;
    }
    /**
     * Get all accounts
     */
    findAll() {
        const stmt = this.db.prepare('SELECT * FROM accounts ORDER BY created_at DESC');
        const rows = stmt.all();
        return rows.map((row) => this.rowToAccount(row));
    }
    /**
     * Get active accounts
     */
    findActive() {
        const stmt = this.db.prepare("SELECT * FROM accounts WHERE status = 'active' ORDER BY created_at DESC");
        const rows = stmt.all();
        return rows.map((row) => this.rowToAccount(row));
    }
    /**
     * Update account state (Playwright cookies)
     */
    updateState(id, state) {
        const now = new Date().toISOString();
        const stmt = this.db.prepare(`
      UPDATE accounts SET state = ?, last_login_at = ?, updated_at = ?
      WHERE id = ?
    `);
        stmt.run(JSON.stringify(state), now, now, id);
    }
    /**
     * Update account last active time
     */
    touch(id) {
        const now = new Date().toISOString();
        const stmt = this.db.prepare('UPDATE accounts SET last_active_at = ?, updated_at = ? WHERE id = ?');
        stmt.run(now, now, id);
    }
    /**
     * Update account configuration
     */
    updateConfig(id, updates) {
        const now = new Date().toISOString();
        const sets = ['updated_at = ?'];
        const values = [now];
        if (updates.name !== undefined) {
            sets.push('name = ?');
            values.push(updates.name);
        }
        if (updates.proxy !== undefined) {
            sets.push('proxy = ?');
            values.push(updates.proxy || null);
        }
        if (updates.status !== undefined) {
            sets.push('status = ?');
            values.push(updates.status);
        }
        values.push(id);
        const stmt = this.db.prepare(`UPDATE accounts SET ${sets.join(', ')} WHERE id = ?`);
        stmt.run(...values);
    }
    /**
     * Delete an account
     */
    delete(id) {
        const stmt = this.db.prepare('DELETE FROM accounts WHERE id = ?');
        const result = stmt.run(id);
        return result.changes > 0;
    }
    rowToAccount(row) {
        return {
            id: row.id,
            name: row.name,
            proxy: row.proxy || undefined,
            state: row.state ? JSON.parse(row.state) : undefined,
            status: row.status,
            lastLoginAt: row.last_login_at ? new Date(row.last_login_at) : undefined,
            lastActiveAt: row.last_active_at ? new Date(row.last_active_at) : undefined,
            createdAt: new Date(row.created_at),
            updatedAt: new Date(row.updated_at),
        };
    }
}
