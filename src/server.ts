import { v2 as webdav } from 'webdav-server';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createAuthContext } from './auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getDirSize(dirPath: string): number {
    let size = 0;
    try {
        const files = fs.readdirSync(dirPath);
        for (const file of files) {
            const filePath = path.join(dirPath, file);
            const stats = fs.statSync(filePath);
            if (stats.isDirectory()) size += getDirSize(filePath);
            else size += stats.size;
        }
    } catch (e) {}
    return size;
}

export function createWebDAVServer(rootPath: string) {
    const { userManager, privilegeManager } = createAuthContext();
    
    const server = new webdav.WebDAVServer({
        httpAuthentication: new webdav.HTTPBasicAuthentication(userManager, 'WebDAV Server'),
        privilegeManager: privilegeManager,
    });

    server.setFileSystem('/', new webdav.PhysicalFileSystem(rootPath), (success) => {
        if (success) console.log(`✅ WebDAV file system mounted on ${rootPath}`);
        else console.error(`❌ Failed to mount WebDAV server on ${rootPath}`);
    });

    return { server, userManager };
}

export function startExpressServer(webdavServer: webdav.WebDAVServer, userManager: webdav.SimpleUserManager, port: number) {
    const app = express();
    const STORAGE_PATH = process.env.STORAGE_PATH || path.join(__dirname, '../storage');

    // Authentication Middleware for all Express routes
    app.use((req, res, next) => {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            res.set('WWW-Authenticate', 'Basic realm="WebDAV Server"');
            return res.status(401).send('Authentication Required');
        }

        const auth = Buffer.from(authHeader.split(' ')[1], 'base64').toString().split(':');
        const username = auth[0];
        const password = auth[1];

        userManager.getUserByName(username, (err, user) => {
            if (user && user.password === password) {
                return next();
            }
            res.set('WWW-Authenticate', 'Basic realm="WebDAV Server"');
            return res.status(401).send('Invalid Credentials');
        });
    });

    app.use(express.static(path.join(__dirname, '../public')));

    // Storage Statistics API
    app.get('/api/storage', (req, res) => {
        try {
            const stats = fs.statfsSync(STORAGE_PATH);
            const total = stats.bsize * stats.blocks;
            const used = getDirSize(STORAGE_PATH);
            res.json({ used, total });
        } catch (e) {
            res.status(500).json({ error: 'Failed to get storage stats' });
        }
    });

    app.use(webdav.extensions.express('/', webdavServer));

    app.listen(port, () => {
        console.log(`🚀 Server is running at http://localhost:${port}`);
        console.log(`🌐 Web UI: http://localhost:${port}/`);
    });
}
