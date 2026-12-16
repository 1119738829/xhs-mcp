/**
 * @fileoverview XhsClient facade class for Xiaohongshu operations.
 * Provides a clean API wrapping the underlying BrowserClient.
 * @module xhs
 */
import { BrowserClient } from './clients/browser.js';
/**
 * High-level client for interacting with Xiaohongshu.
 *
 * Wraps BrowserClient to provide a clean facade for all Xiaohongshu operations.
 * Each XhsClient instance is associated with a single account.
 *
 * @example
 * ```typescript
 * const client = new XhsClient({
 *   accountId: 'my-account',
 *   state: savedState,
 *   onStateChange: (state) => saveState(state),
 * });
 *
 * const results = await client.search('keyword');
 * await client.close();
 * ```
 */
export class XhsClient {
    browserClient;
    options;
    constructor(options = {}) {
        this.options = options;
        this.browserClient = new BrowserClient({
            accountId: options.accountId,
            state: options.state,
            proxy: options.proxy,
            onStateChange: options.onStateChange,
        });
    }
    get accountId() {
        return this.options.accountId;
    }
    async init() {
        await this.browserClient.init();
    }
    async checkLoginStatus() {
        return await this.browserClient.checkLoginStatus();
    }
    async search(keyword, count = 20, timeout = 60000, filters) {
        return await this.browserClient.search(keyword, count, timeout, filters);
    }
    async getNote(noteId, xsecToken) {
        return await this.browserClient.getNote(noteId, xsecToken);
    }
    async getUserProfile(userId, xsecToken) {
        return await this.browserClient.getUserProfile(userId, xsecToken);
    }
    async listFeeds() {
        return await this.browserClient.listFeeds();
    }
    // New methods for publishing
    async publishContent(params) {
        return await this.browserClient.publishContent(params);
    }
    async publishVideo(params) {
        return await this.browserClient.publishVideo(params);
    }
    // New methods for interactions
    async likeFeed(noteId, xsecToken, unlike = false) {
        return await this.browserClient.likeFeed(noteId, xsecToken, unlike);
    }
    async favoriteFeed(noteId, xsecToken, unfavorite = false) {
        return await this.browserClient.favoriteFeed(noteId, xsecToken, unfavorite);
    }
    // New methods for comments
    async postComment(noteId, xsecToken, content) {
        return await this.browserClient.postComment(noteId, xsecToken, content);
    }
    async replyComment(noteId, xsecToken, commentId, content) {
        return await this.browserClient.replyComment(noteId, xsecToken, commentId, content);
    }
    // Like comment
    async likeComment(noteId, xsecToken, commentId, unlike = false) {
        return await this.browserClient.likeComment(noteId, xsecToken, commentId, unlike);
    }
    // Cookie management
    async deleteCookies() {
        return await this.browserClient.deleteCookies();
    }
    // Creator center methods
    async getMyPublishedNotes(tab, limit, timeout) {
        return await this.browserClient.getMyPublishedNotes(tab, limit, timeout);
    }
    // Notification methods
    async getNotifications(type, limit) {
        return await this.browserClient.getNotifications(type, limit);
    }
    // Explore methods
    async explore(params) {
        if (!this.options.accountId) {
            throw new Error('accountId is required for explore');
        }
        if (!this.options.accountName) {
            throw new Error('accountName is required for explore');
        }
        return await this.browserClient.explore(this.options.accountId, this.options.accountName, params);
    }
    /**
     * 停止 explore 会话
     * @param sessionId 会话 ID，不指定则停止所有会话
     * @returns 被停止的会话 ID 列表
     */
    stopExplore(sessionId) {
        return this.browserClient.stopExplore(sessionId);
    }
    /**
     * 获取当前正在运行的 explore 会话 ID 列表
     */
    getActiveExploreSessions() {
        return this.browserClient.getActiveExploreSessions();
    }
    async close() {
        await this.browserClient.close();
    }
}
