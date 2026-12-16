/**
 * @fileoverview Explore Repository - 探索会话和日志管理
 * @module db/repos/explore
 */
import { randomUUID } from 'crypto';
/**
 * Explore Repository - 管理探索会话和日志
 */
export class ExploreRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    /**
     * 创建新的探索会话
     */
    createSession(accountId, config) {
        const sessionId = randomUUID();
        const now = new Date().toISOString();
        this.db
            .prepare(`
      INSERT INTO explore_sessions (id, account_id, started_at, config, status)
      VALUES (?, ?, ?, ?, 'running')
    `)
            .run(sessionId, accountId, now, config ? JSON.stringify(config) : null);
        return sessionId;
    }
    /**
     * 更新会话统计
     */
    updateSessionStats(sessionId, stats) {
        const updates = [];
        const values = [];
        if (stats.notesSeen !== undefined) {
            updates.push('notes_seen = ?');
            values.push(stats.notesSeen);
        }
        if (stats.notesOpened !== undefined) {
            updates.push('notes_opened = ?');
            values.push(stats.notesOpened);
        }
        if (stats.notesLiked !== undefined) {
            updates.push('notes_liked = ?');
            values.push(stats.notesLiked);
        }
        if (stats.notesCommented !== undefined) {
            updates.push('notes_commented = ?');
            values.push(stats.notesCommented);
        }
        if (updates.length === 0)
            return;
        values.push(sessionId);
        this.db
            .prepare(`
      UPDATE explore_sessions SET ${updates.join(', ')} WHERE id = ?
    `)
            .run(...values);
    }
    /**
     * 结束会话
     */
    endSession(sessionId, status = 'completed') {
        const now = new Date().toISOString();
        this.db
            .prepare(`
      UPDATE explore_sessions SET ended_at = ?, status = ? WHERE id = ?
    `)
            .run(now, status, sessionId);
    }
    /**
     * 记录探索日志
     */
    logAction(sessionId, entry) {
        this.db
            .prepare(`
      INSERT INTO explore_logs (session_id, note_id, note_title, action, content, ai_reason)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
            .run(sessionId, entry.noteId, entry.noteTitle || null, entry.action, entry.content || null, entry.aiReason || null);
    }
    /**
     * 批量记录已看到的笔记
     */
    logSeenNotes(sessionId, notes) {
        const stmt = this.db.prepare(`
      INSERT INTO explore_logs (session_id, note_id, note_title, action)
      VALUES (?, ?, ?, 'seen')
    `);
        for (const note of notes) {
            stmt.run(sessionId, note.id, note.title);
        }
    }
    /**
     * 记录已探索的笔记（用于去重）
     */
    markNoteExplored(accountId, noteId, interacted = false) {
        this.db
            .prepare(`
      INSERT OR IGNORE INTO explored_notes (account_id, note_id, interacted)
      VALUES (?, ?, ?)
    `)
            .run(accountId, noteId, interacted ? 1 : 0);
        if (interacted) {
            this.db
                .prepare(`
        UPDATE explored_notes SET interacted = 1 WHERE account_id = ? AND note_id = ?
      `)
                .run(accountId, noteId);
        }
    }
    /**
     * 批量记录已探索的笔记
     */
    markNotesExplored(accountId, noteIds) {
        const stmt = this.db.prepare(`
      INSERT OR IGNORE INTO explored_notes (account_id, note_id)
      VALUES (?, ?)
    `);
        for (const noteId of noteIds) {
            stmt.run(accountId, noteId);
        }
    }
    /**
     * 检查笔记是否已探索过
     */
    isNoteExplored(accountId, noteId) {
        const row = this.db
            .prepare(`
      SELECT 1 FROM explored_notes WHERE account_id = ? AND note_id = ?
    `)
            .get(accountId, noteId);
        return !!row;
    }
    /**
     * 过滤出未探索过的笔记
     */
    filterUnexploredNotes(accountId, noteIds) {
        if (noteIds.length === 0)
            return [];
        const placeholders = noteIds.map(() => '?').join(',');
        const exploredRows = this.db
            .prepare(`
      SELECT note_id FROM explored_notes
      WHERE account_id = ? AND note_id IN (${placeholders})
    `)
            .all(accountId, ...noteIds);
        const exploredSet = new Set(exploredRows.map((r) => r.note_id));
        return noteIds.filter((id) => !exploredSet.has(id));
    }
    /**
     * 获取会话结果
     */
    getSessionResult(sessionId) {
        const session = this.db
            .prepare(`
      SELECT * FROM explore_sessions WHERE id = ?
    `)
            .get(sessionId);
        if (!session)
            return null;
        const logs = this.db
            .prepare(`
      SELECT * FROM explore_logs
      WHERE session_id = ? AND action != 'seen'
      ORDER BY created_at ASC
    `)
            .all(sessionId);
        // 计算持续时间
        const startedAt = new Date(session.started_at);
        const endedAt = session.ended_at ? new Date(session.ended_at) : new Date();
        const duration = Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000);
        return {
            sessionId: session.id,
            accountId: session.account_id,
            startedAt: session.started_at,
            endedAt: session.ended_at,
            duration,
            stats: {
                notesSeen: session.notes_seen,
                notesOpened: session.notes_opened,
                notesLiked: session.notes_liked,
                notesCommented: session.notes_commented,
            },
            actions: logs.map((log) => ({
                noteId: log.note_id,
                noteTitle: log.note_title,
                action: log.action,
                content: log.content,
                aiReason: log.ai_reason,
                timestamp: log.created_at,
            })),
        };
    }
    /**
     * 获取账户的最近探索会话
     */
    getRecentSessions(accountId, limit = 10) {
        return this.db
            .prepare(`
      SELECT * FROM explore_sessions
      WHERE account_id = ?
      ORDER BY started_at DESC
      LIMIT ?
    `)
            .all(accountId, limit);
    }
}
