#!/bin/bash

# Configuration
BACKUP_NAME="4ydav_$(date +%Y%m%d_%H%M%S).tar.gz"
echo "📦 Creating portable backup: $BACKUP_NAME"

# Create a temporary list of files to backup
# We EXCLUDE node_modules and dist to keep it lightweight (we'll rebuild on the new server)
tar --exclude='node_modules' --exclude='dist' --exclude='*.pid' --exclude='*.log' -czf "$BACKUP_NAME" .

echo "✅ Backup complete: $BACKUP_NAME"
echo "🚀 To migrate: Copy this file to your NEW server and run 'sh restore.sh $BACKUP_NAME'"
