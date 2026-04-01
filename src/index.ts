import { createWebDAVServer, startExpressServer } from './server.js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = parseInt(process.env.PORT || '1900', 10);
const STORAGE_PATH = process.env.STORAGE_PATH || path.join(__dirname, '../storage');

// Ensure storage path exists
if (!fs.existsSync(STORAGE_PATH)) {
    fs.mkdirSync(STORAGE_PATH, { recursive: true });
}

console.log('🚀 Premium WebDAV Server Starting...');
console.log(`📂 Storage Location: ${STORAGE_PATH}`);

const { server, userManager } = createWebDAVServer(STORAGE_PATH);

// Start the integrated Express server
startExpressServer(server, userManager, PORT);
