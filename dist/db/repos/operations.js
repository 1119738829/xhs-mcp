/**
 * @fileoverview Operations repository for database operations.
 * @module db/repos/operations
 */
/**
 * Operations repository - manages operation log CRUD operations
 */
export class OperationRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    /**
     * Log an operation
     */
    log(params) {
        const stmt = this.db.prepare(`
      INSERT INTO operation_logs (account_id, action, target_id, params, result, success, error, duration_ms)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
        const info = stmt.run(params.accountId, params.action, params.targetId || null, params.params ? JSON.stringify(params.params) : null, params.result ? JSON.stringify(params.result) : null, params.success ? 1 : 0, params.error || null, params.durationMs || null);
        return info.lastInsertRowid;
    }
    /**
     * Get operation logs for an account
     */
    findByAccountId(accountId, options) {
        const limit = options?.limit || 100;
        const offset = options?.offset || 0;
        let sql = 'SELECT * FROM operation_logs WHERE account_id = ?';
        const params = [accountId];
        if (options?.action) {
            sql += ' AND action = ?';
            params.push(options.action);
        }
        sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);
        const stmt = this.db.prepare(sql);
        const rows = stmt.all(...params);
        return rows.map((row) => ({
            id: row.id,
            accountId: row.account_id,
            action: row.action,
            targetId: row.target_id || undefined,
            params: row.params ? JSON.parse(row.params) : undefined,
            result: row.result ? JSON.parse(row.result) : undefined,
            success: Boolean(row.success),
            error: row.error || undefined,
            durationMs: row.duration_ms || undefined,
            createdAt: new Date(row.created_at),
        }));
    }
    /**
     * Get account statistics
     */
    getStats(accountId) {
        const totalStmt = this.db.prepare('SELECT COUNT(*) as count FROM operation_logs WHERE account_id = ?');
        const successStmt = this.db.prepare('SELECT COUNT(*) as count FROM operation_logs WHERE account_id = ? AND success = 1');
        const byActionStmt = this.db.prepare('SELECT action, COUNT(*) as count FROM operation_logs WHERE account_id = ? GROUP BY action');
        const lastOpStmt = this.db.prepare('SELECT created_at FROM operation_logs WHERE account_id = ? ORDER BY created_at DESC LIMIT 1');
        const total = totalStmt.get(accountId).count;
        const successful = successStmt.get(accountId).count;
        const byAction = byActionStmt.all(accountId);
        const lastOp = lastOpStmt.get(accountId);
        const operationsByAction = {};
        for (const row of byAction) {
            operationsByAction[row.action] = row.count;
        }
        return {
            totalOperations: total,
            successfulOperations: successful,
            failedOperations: total - successful,
            operationsByAction,
            lastOperation: lastOp ? new Date(lastOp.created_at) : undefined,
        };
    }
}
