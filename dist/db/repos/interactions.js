/**
 * @fileoverview Interactions repository for database operations.
 * @module db/repos/interactions
 */
/**
 * Interactions repository - manages interaction records
 */
export class InteractionRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    /**
     * Record an interaction
     */
    record(params) {
        const stmt = this.db.prepare(`
      INSERT INTO interactions (account_id, target_note_id, target_user_id, action, comment_id, comment_content, success, error)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
        const info = stmt.run(params.accountId, params.targetNoteId, params.targetUserId || null, params.action, params.commentId || null, params.commentContent || null, params.success ? 1 : 0, params.error || null);
        return info.lastInsertRowid;
    }
}
