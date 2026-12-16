/**
 * @fileoverview Repository for my published notes (cached from creator center).
 * @module db/repos/my-notes
 */
/**
 * Repository for my published notes operations.
 */
export class MyNotesRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    /**
     * 将数据库行转换为业务对象
     */
    toNote(row) {
        return {
            id: row.id,
            accountId: row.account_id,
            type: row.type,
            title: row.title,
            publishTime: row.publish_time,
            images: row.images ? JSON.parse(row.images) : [],
            likes: row.likes,
            collectedCount: row.collected_count,
            commentsCount: row.comments_count,
            sharedCount: row.shared_count,
            viewCount: row.view_count,
            sticky: !!row.sticky,
            level: row.level,
            permissionCode: row.permission_code,
            permissionMsg: row.permission_msg,
            schedulePostTime: row.schedule_post_time,
            xsecToken: row.xsec_token,
            fetchedAt: new Date(row.fetched_at),
            updatedAt: new Date(row.updated_at),
        };
    }
    /**
     * 插入或更新笔记（upsert）
     */
    upsert(accountId, note) {
        const sql = `
      INSERT INTO my_published_notes (
        id, account_id, type, title, publish_time, images,
        likes, collected_count, comments_count, shared_count, view_count,
        sticky, level, permission_code, permission_msg, schedule_post_time,
        xsec_token, fetched_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )
      ON CONFLICT(id) DO UPDATE SET
        type = excluded.type,
        title = excluded.title,
        publish_time = excluded.publish_time,
        images = excluded.images,
        likes = excluded.likes,
        collected_count = excluded.collected_count,
        comments_count = excluded.comments_count,
        shared_count = excluded.shared_count,
        view_count = excluded.view_count,
        sticky = excluded.sticky,
        level = excluded.level,
        permission_code = excluded.permission_code,
        permission_msg = excluded.permission_msg,
        schedule_post_time = excluded.schedule_post_time,
        xsec_token = excluded.xsec_token,
        fetched_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
    `;
        this.db
            .prepare(sql)
            .run(note.id, accountId, note.type ?? 'normal', note.title, note.publishTime ?? null, note.images ? JSON.stringify(note.images) : null, note.likes ?? 0, note.collectedCount ?? 0, note.commentsCount ?? 0, note.sharedCount ?? 0, note.viewCount ?? 0, note.sticky ? 1 : 0, note.level ?? 0, note.permissionCode ?? 0, note.permissionMsg ?? null, note.schedulePostTime ?? 0, note.xsecToken ?? null);
    }
    /**
     * 批量插入或更新笔记
     */
    upsertBatch(accountId, notes) {
        let inserted = 0;
        let updated = 0;
        const transaction = this.db.transaction(() => {
            for (const note of notes) {
                // 检查是否已存在
                const existing = this.db.prepare('SELECT id FROM my_published_notes WHERE id = ?').get(note.id);
                this.upsert(accountId, note);
                if (existing) {
                    updated++;
                }
                else {
                    inserted++;
                }
            }
        });
        transaction();
        return { inserted, updated };
    }
    /**
     * 根据账户ID查询笔记，支持多条件过滤
     */
    findByAccountId(accountId, filter) {
        const conditions = ['account_id = ?'];
        const params = [accountId];
        if (filter) {
            if (filter.type !== undefined) {
                conditions.push('type = ?');
                params.push(filter.type);
            }
            if (filter.level !== undefined) {
                conditions.push('level = ?');
                params.push(filter.level);
            }
            if (filter.sticky !== undefined) {
                conditions.push('sticky = ?');
                params.push(filter.sticky ? 1 : 0);
            }
            if (filter.permissionCode !== undefined) {
                conditions.push('permission_code = ?');
                params.push(filter.permissionCode);
            }
            if (filter.titleContains) {
                conditions.push('title LIKE ?');
                params.push(`%${filter.titleContains}%`);
            }
            if (filter.minLikes !== undefined) {
                conditions.push('likes >= ?');
                params.push(filter.minLikes);
            }
            if (filter.minCollected !== undefined) {
                conditions.push('collected_count >= ?');
                params.push(filter.minCollected);
            }
            if (filter.minComments !== undefined) {
                conditions.push('comments_count >= ?');
                params.push(filter.minComments);
            }
            if (filter.minViews !== undefined) {
                conditions.push('view_count >= ?');
                params.push(filter.minViews);
            }
            if (filter.publishTimeStart) {
                conditions.push('publish_time >= ?');
                params.push(filter.publishTimeStart);
            }
            if (filter.publishTimeEnd) {
                conditions.push('publish_time <= ?');
                params.push(filter.publishTimeEnd);
            }
        }
        const orderBy = filter?.orderBy ?? 'publish_time';
        const orderDir = filter?.orderDir ?? 'desc';
        const limit = filter?.limit ?? 100;
        const offset = filter?.offset ?? 0;
        const sql = `
      SELECT * FROM my_published_notes
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${orderBy} ${orderDir}
      LIMIT ? OFFSET ?
    `;
        params.push(limit, offset);
        const rows = this.db.prepare(sql).all(...params);
        return rows.map((row) => this.toNote(row));
    }
    /**
     * 根据ID查询单个笔记
     */
    findById(noteId) {
        const row = this.db.prepare('SELECT * FROM my_published_notes WHERE id = ?').get(noteId);
        return row ? this.toNote(row) : null;
    }
    /**
     * 获取账户的笔记数量
     */
    countByAccountId(accountId, filter) {
        const conditions = ['account_id = ?'];
        const params = [accountId];
        if (filter) {
            if (filter.type !== undefined) {
                conditions.push('type = ?');
                params.push(filter.type);
            }
            if (filter.level !== undefined) {
                conditions.push('level = ?');
                params.push(filter.level);
            }
            if (filter.sticky !== undefined) {
                conditions.push('sticky = ?');
                params.push(filter.sticky ? 1 : 0);
            }
        }
        const sql = `
      SELECT COUNT(*) as count FROM my_published_notes
      WHERE ${conditions.join(' AND ')}
    `;
        const result = this.db.prepare(sql).get(...params);
        return result.count;
    }
    /**
     * 获取最后一次获取时间
     */
    getLastFetchTime(accountId) {
        const row = this.db
            .prepare('SELECT MAX(fetched_at) as last_fetched FROM my_published_notes WHERE account_id = ?')
            .get(accountId);
        return row?.last_fetched ? new Date(row.last_fetched) : null;
    }
    /**
     * 删除账户的所有笔记缓存
     */
    deleteByAccountId(accountId) {
        const result = this.db.prepare('DELETE FROM my_published_notes WHERE account_id = ?').run(accountId);
        return result.changes;
    }
    /**
     * 获取统计信息
     */
    getStats(accountId) {
        const total = this.countByAccountId(accountId);
        const normal = this.countByAccountId(accountId, { type: 'normal' });
        const video = this.countByAccountId(accountId, { type: 'video' });
        const statsRow = this.db
            .prepare(`
        SELECT
          COALESCE(SUM(likes), 0) as total_likes,
          COALESCE(SUM(collected_count), 0) as total_collected,
          COALESCE(SUM(comments_count), 0) as total_comments,
          COALESCE(SUM(view_count), 0) as total_views
        FROM my_published_notes WHERE account_id = ?
      `)
            .get(accountId);
        const levelRows = this.db
            .prepare(`
        SELECT level, COUNT(*) as count
        FROM my_published_notes
        WHERE account_id = ?
        GROUP BY level
      `)
            .all(accountId);
        const byLevel = {};
        for (const row of levelRows) {
            byLevel[row.level] = row.count;
        }
        return {
            total,
            normal,
            video,
            totalLikes: statsRow.total_likes,
            totalCollected: statsRow.total_collected,
            totalComments: statsRow.total_comments,
            totalViews: statsRow.total_views,
            byLevel,
        };
    }
}
