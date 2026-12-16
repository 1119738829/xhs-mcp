/**
 * @fileoverview Logger utility for xhs-mcp
 * Provides structured logging to both console (stderr) and file
 */
import * as fs from 'fs';
import { config, paths } from './config.js';
// Log levels
export var LogLevel;
(function (LogLevel) {
    LogLevel[LogLevel["DEBUG"] = 0] = "DEBUG";
    LogLevel[LogLevel["INFO"] = 1] = "INFO";
    LogLevel[LogLevel["WARN"] = 2] = "WARN";
    LogLevel[LogLevel["ERROR"] = 3] = "ERROR";
})(LogLevel || (LogLevel = {}));
// Log level names
const LEVEL_NAMES = {
    [LogLevel.DEBUG]: 'DEBUG',
    [LogLevel.INFO]: 'INFO',
    [LogLevel.WARN]: 'WARN',
    [LogLevel.ERROR]: 'ERROR',
};
// Map config log level to enum
const LOG_LEVEL_MAP = {
    debug: LogLevel.DEBUG,
    info: LogLevel.INFO,
    warn: LogLevel.WARN,
    error: LogLevel.ERROR,
};
// Current log level from config
let currentLogLevel = LOG_LEVEL_MAP[config.log.level] ?? LogLevel.DEBUG;
// Log file path from config
const LOG_DIR = paths.logs;
const LOG_FILE = paths.logFile;
// Ensure log directory exists
if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
}
// Log file stream
let logStream = null;
function getLogStream() {
    if (!logStream) {
        logStream = fs.createWriteStream(LOG_FILE, { flags: 'a' });
    }
    return logStream;
}
/**
 * Format a log message
 */
function formatMessage(level, module, message, data) {
    const timestamp = new Date().toISOString();
    const levelName = LEVEL_NAMES[level];
    let formatted = `${timestamp} [${levelName}] [${module}] ${message}`;
    if (data !== undefined) {
        if (typeof data === 'object') {
            try {
                formatted += ` ${JSON.stringify(data)}`;
            }
            catch {
                formatted += ` [Object]`;
            }
        }
        else {
            formatted += ` ${data}`;
        }
    }
    return formatted;
}
/**
 * Write log to file and console
 */
function writeLog(level, module, message, data) {
    if (level < currentLogLevel) {
        return;
    }
    const formatted = formatMessage(level, module, message, data);
    // Write to stderr (console)
    console.error(formatted);
    // Write to file
    try {
        const stream = getLogStream();
        stream.write(formatted + '\n');
    }
    catch {
        // Ignore file write errors
    }
}
/**
 * Create a logger instance for a specific module
 */
export function createLogger(module) {
    return {
        debug: (message, data) => writeLog(LogLevel.DEBUG, module, message, data),
        info: (message, data) => writeLog(LogLevel.INFO, module, message, data),
        warn: (message, data) => writeLog(LogLevel.WARN, module, message, data),
        error: (message, data) => writeLog(LogLevel.ERROR, module, message, data),
    };
}
/**
 * Set the minimum log level
 */
export function setLogLevel(level) {
    currentLogLevel = level;
}
/**
 * Get the log file path
 */
export function getLogFilePath() {
    return LOG_FILE;
}
/**
 * Close the log stream (call on shutdown)
 */
export function closeLogger() {
    if (logStream) {
        logStream.end();
        logStream = null;
    }
}
// Default logger instance
export const logger = createLogger('xhs-mcp');
