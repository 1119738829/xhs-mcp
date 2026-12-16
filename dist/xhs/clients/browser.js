/**
 * @fileoverview Browser automation client for Xiaohongshu.
 * Uses Playwright to interact with the Xiaohongshu website with anti-detection measures.
 *
 * This module uses composition pattern to provide full browser automation functionality:
 * - AuthService: Login and session management
 * - SearchService: Search functionality
 * - ContentService: Note and user profile retrieval
 * - PublishService: Content publishing
 * - InteractService: Like, favorite, and comment actions
 *
 * @module xhs/clients/browser
 */
export { BROWSER_ARGS, TIMEOUTS, SEARCH_DEFAULTS, SCROLL_CONFIG, DELAYS, REQUEST_INTERVAL, PUBLISH_SELECTORS, INTERACTION_SELECTORS, COMMENT_SELECTORS, SEARCH_FILTER_MAP, QR_CODE_SELECTOR, LOGIN_STATUS_SELECTOR, URLS, } from './constants.js';
// Import context and services
import { BrowserContextManager } from './context.js';
import { AuthService } from './services/auth.js';
import { SearchService } from './services/search.js';
import { ContentService } from './services/content.js';
import { PublishService } from './services/publish.js';
import { InteractService } from './services/interact.js';
import { CreatorService } from './services/creator.js';
import { NotificationService } from './services/notification.js';
import { ExploreService } from './services/explore.js';
/**
 * Low-level browser automation client for Xiaohongshu.
 *
 * Uses Playwright to control a Chromium browser with anti-detection measures.
 * Handles all direct interactions with the Xiaohongshu website including:
 * - Login via QR code
 * - Searching notes
 * - Fetching note details
 * - Publishing content
 * - Interacting with notes (like, favorite, comment)
 *
 * @example
 * ```typescript
 * const client = new BrowserClient({ state: savedState });
 * await client.init();
 * const results = await client.search('keyword');
 * await client.close();
 * ```
 */
export class BrowserClient {
    ctx;
    authService;
    searchService;
    contentService;
    publishService;
    interactService;
    creatorService;
    notificationService;
    exploreService;
    constructor(options = {}) {
        this.ctx = new BrowserContextManager(options);
        this.authService = new AuthService(this.ctx);
        this.searchService = new SearchService(this.ctx);
        this.contentService = new ContentService(this.ctx);
        this.publishService = new PublishService(this.ctx);
        this.interactService = new InteractService(this.ctx);
        this.creatorService = new CreatorService(this.ctx);
        this.notificationService = new NotificationService(this.ctx);
        this.exploreService = new ExploreService(this.ctx);
    }
    // ============ Context Methods ============
    /**
     * Get the current account ID
     */
    get accountId() {
        return this.ctx.accountId;
    }
    /**
     * Initialize browser with optional headless mode
     */
    async init(headless = true) {
        return this.ctx.init(headless);
    }
    /**
     * Close browser and cleanup resources
     */
    async close() {
        return this.ctx.close();
    }
    /**
     * Delete login cookies and clear session state.
     */
    async deleteCookies() {
        return this.ctx.deleteCookies();
    }
    // ============ Auth Methods ============
    /**
     * Check login status and extract user info
     */
    async checkLoginStatus() {
        return this.authService.checkLoginStatus();
    }
    // ============ Search Methods ============
    /**
     * Search Xiaohongshu notes
     */
    async search(keyword, count, timeout, filters) {
        return this.searchService.search(keyword, count, timeout, filters);
    }
    // ============ Content Methods ============
    /**
     * Get note details including content, images, stats, and comments
     */
    async getNote(noteId, xsecToken) {
        return this.contentService.getNote(noteId, xsecToken);
    }
    /**
     * Get user profile information and their published notes
     */
    async getUserProfile(userId, xsecToken) {
        return this.contentService.getUserProfile(userId, xsecToken);
    }
    /**
     * Get homepage recommended feeds
     */
    async listFeeds() {
        return this.contentService.listFeeds();
    }
    // ============ Publish Methods ============
    /**
     * Publish an image/text note
     */
    async publishContent(params) {
        return this.publishService.publishContent(params);
    }
    /**
     * Publish a video note
     */
    async publishVideo(params) {
        return this.publishService.publishVideo(params);
    }
    // ============ Interact Methods ============
    /**
     * Like or unlike a note
     */
    async likeFeed(noteId, xsecToken, unlike) {
        return this.interactService.likeFeed(noteId, xsecToken, unlike);
    }
    /**
     * Favorite (collect) or unfavorite a note
     */
    async favoriteFeed(noteId, xsecToken, unfavorite) {
        return this.interactService.favoriteFeed(noteId, xsecToken, unfavorite);
    }
    /**
     * Post a comment on a note
     */
    async postComment(noteId, xsecToken, content) {
        return this.interactService.postComment(noteId, xsecToken, content);
    }
    /**
     * Reply to a comment on a note
     */
    async replyComment(noteId, xsecToken, commentId, content) {
        return this.interactService.replyComment(noteId, xsecToken, commentId, content);
    }
    /**
     * Like or unlike a comment
     */
    async likeComment(noteId, xsecToken, commentId, unlike) {
        return this.interactService.likeComment(noteId, xsecToken, commentId, unlike);
    }
    // ============ Creator Methods ============
    /**
     * Get list of published notes from creator center
     */
    async getMyPublishedNotes(tab, limit, timeout) {
        return this.creatorService.getMyPublishedNotes(tab, limit, timeout);
    }
    // ============ Notification Methods ============
    /**
     * Get notifications (mentions, likes, connections)
     */
    async getNotifications(type, limit) {
        return this.notificationService.getNotifications(type, limit);
    }
    // ============ Explore Methods ============
    /**
     * Automatically browse the explore page
     * Simulates human behavior, opening notes, liking, and commenting based on probability
     */
    async explore(accountId, accountName, params) {
        return this.exploreService.explore(accountId, accountName, params);
    }
    /**
     * 停止 explore 会话
     * @param sessionId 会话 ID，不指定则停止所有会话
     * @returns 被停止的会话 ID 列表
     */
    stopExplore(sessionId) {
        return this.exploreService.stopExplore(sessionId);
    }
    /**
     * 获取当前正在运行的 explore 会话 ID 列表
     */
    getActiveExploreSessions() {
        return this.exploreService.getActiveSessions();
    }
}
