/**
 * @fileoverview Downloads repository for database operations.
 * @module db/repos/downloads
 */
/**
 * Downloads repository - manages download records
 */
export class DownloadRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    /**
     * Record a download
     */
    record(params) {
        const stmt = this.db.prepare(`
      INSERT INTO downloads (note_id, file_type, file_path, original_url, file_size)
      VALUES (?, ?, ?, ?, ?)
    `);
        const info = stmt.run(params.noteId, params.fileType, params.filePath, params.originalUrl || null, params.fileSize || null);
        return info.lastInsertRowid;
    }
    /**
     * Get downloads for a note
     */
    findByNoteId(noteId) {
        const stmt = this.db.prepare('SELECT * FROM downloads WHERE note_id = ? ORDER BY created_at DESC');
        return stmt.all(noteId);
    }
}
