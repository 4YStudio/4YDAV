#!/bin/bash

BACKUP_FILE=$1

if [ -z "$BACKUP_FILE" ]; then
    echo "❌ Error: Please provide the backup filename as an argument."
    echo "Usage: sh restore.sh 4ydav_20240321.tar.gz"
    exit 1
fi

if [ ! -f "$BACKUP_FILE" ]; then
    echo "❌ Error: Backup file not found."
    exit 1
fi

echo "🚀 Restoring from $BACKUP_FILE..."

# 1. Unpack (overwrite current directory)
tar -xzf "$BACKUP_FILE" 

# 2. Reinstall dependencies
echo "📦 Reinstalling dependencies (this may take a minute)..."
npm install --omit=dev  # Build for production

# 3. Build the project
echo "🛠️ Compiling TypeScript..."
npm run build

# 4. Starting the service
echo "✅ Restore successful. Ready to run."
if command -v pm2 > /dev/null; then
    pm2 stop 4ydav 2>/dev/null || true
    pm2 start dist/index.js --name 4ydav
    echo "🎉 Service started via PM2."
else
    echo "🎉 Starting service in foreground..."
    npm start
fi
