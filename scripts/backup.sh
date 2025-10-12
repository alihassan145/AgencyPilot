#!/bin/bash

# Agency Pro Backup Script
# Comprehensive backup solution for role and permission data

set -e

# Configuration
APP_NAME="agency-pro"
BACKUP_BASE_DIR="/var/backups/agency-pro"
DB_NAME="agency-pro-prod"
RETENTION_DAYS=30
LOG_FILE="/var/log/agency-pro-backup.log"
ENCRYPTION_KEY_FILE="/etc/agency-pro/backup.key"
S3_BUCKET="${BACKUP_S3_BUCKET:-}"
NOTIFICATION_EMAIL="${BACKUP_NOTIFICATION_EMAIL:-admin@agency-pro.com}"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Logging functions
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_FILE"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "$LOG_FILE"
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1" | tee -a "$LOG_FILE"
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1" | tee -a "$LOG_FILE"
}

# Create backup directory structure
create_backup_structure() {
    local backup_date=$(date +'%Y%m%d_%H%M%S')
    BACKUP_DIR="$BACKUP_BASE_DIR/$backup_date"
    
    mkdir -p "$BACKUP_DIR"/{database,application,config,logs}
    
    log "Created backup directory: $BACKUP_DIR"
    echo "$BACKUP_DIR" > /tmp/agency-pro-current-backup
}

# Database backup with role and permission focus
backup_database() {
    log "Starting database backup..."
    
    local db_backup_dir="$BACKUP_DIR/database"
    
    # Full database backup
    log "Creating full database backup..."
    mongodump --db "$DB_NAME" --out "$db_backup_dir/full" --quiet
    
    if [ $? -eq 0 ]; then
        success "Full database backup completed"
    else
        error "Full database backup failed"
        return 1
    fi
    
    # Specific collections backup with extra attention to RBAC data
    log "Creating focused RBAC data backup..."
    
    # Critical RBAC collections
    local rbac_collections=("users" "roles" "departments" "auditlogs")
    
    for collection in "${rbac_collections[@]}"; do
        log "Backing up collection: $collection"
        
        # JSON export for readability and portability
        mongoexport --db "$DB_NAME" --collection "$collection" \
                   --out "$db_backup_dir/json/${collection}.json" \
                   --jsonArray --pretty
        
        # BSON export for exact restoration
        mongodump --db "$DB_NAME" --collection "$collection" \
                 --out "$db_backup_dir/bson"
        
        if [ $? -eq 0 ]; then
            success "Collection $collection backed up successfully"
        else
            error "Failed to backup collection $collection"
        fi
    done
    
    # Create backup metadata
    cat > "$db_backup_dir/metadata.json" << EOF
{
  "backup_date": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "database_name": "$DB_NAME",
  "backup_type": "full_with_rbac_focus",
  "collections": $(printf '%s\n' "${rbac_collections[@]}" | jq -R . | jq -s .),
  "mongodb_version": "$(mongod --version | head -1)",
  "backup_size": "$(du -sh $db_backup_dir | cut -f1)"
}
EOF
    
    success "Database backup completed with metadata"
}

# Application configuration backup
backup_application_config() {
    log "Backing up application configuration..."
    
    local config_backup_dir="$BACKUP_DIR/config"
    
    # Environment files
    if [ -f "/var/www/agency-pro/backend/.env" ]; then
        cp "/var/www/agency-pro/backend/.env" "$config_backup_dir/backend.env"
        success "Backend environment file backed up"
    fi
    
    if [ -f "/var/www/agency-pro/frontend/.env" ]; then
        cp "/var/www/agency-pro/frontend/.env" "$config_backup_dir/frontend.env"
        success "Frontend environment file backed up"
    fi
    
    # PM2 configuration
    if pm2 list | grep -q "$APP_NAME"; then
        pm2 save --force
        cp ~/.pm2/dump.pm2 "$config_backup_dir/pm2-processes.json" 2>/dev/null || true
        success "PM2 configuration backed up"
    fi
    
    # Nginx configuration (if exists)
    if [ -f "/etc/nginx/sites-available/agency-pro" ]; then
        cp "/etc/nginx/sites-available/agency-pro" "$config_backup_dir/nginx.conf"
        success "Nginx configuration backed up"
    fi
    
    # SSL certificates (if exists)
    if [ -d "/etc/letsencrypt/live" ]; then
        cp -r "/etc/letsencrypt/live" "$config_backup_dir/ssl-certs" 2>/dev/null || true
        success "SSL certificates backed up"
    fi
}

# Application files backup
backup_application_files() {
    log "Backing up critical application files..."
    
    local app_backup_dir="$BACKUP_DIR/application"
    local app_path="/var/www/agency-pro"
    
    if [ -d "$app_path" ]; then
        # Backup critical directories only (exclude node_modules, logs, etc.)
        rsync -av --exclude='node_modules' \
                  --exclude='logs' \
                  --exclude='uploads' \
                  --exclude='.git' \
                  --exclude='dist' \
                  --exclude='build' \
                  "$app_path/" "$app_backup_dir/"
        
        success "Application files backed up"
    else
        warning "Application directory not found: $app_path"
    fi
}

# Log files backup
backup_logs() {
    log "Backing up log files..."
    
    local logs_backup_dir="$BACKUP_DIR/logs"
    
    # Application logs
    if [ -f "/var/log/agency-pro.log" ]; then
        cp "/var/log/agency-pro.log" "$logs_backup_dir/"
    fi
    
    # PM2 logs
    if [ -d "~/.pm2/logs" ]; then
        cp -r ~/.pm2/logs "$logs_backup_dir/pm2-logs" 2>/dev/null || true
    fi
    
    # System logs (last 7 days)
    journalctl --since="7 days ago" --until="now" > "$logs_backup_dir/system.log" 2>/dev/null || true
    
    success "Log files backed up"
}

# Encrypt backup
encrypt_backup() {
    if [ ! -f "$ENCRYPTION_KEY_FILE" ]; then
        warning "Encryption key not found, skipping encryption"
        return 0
    fi
    
    log "Encrypting backup..."
    
    cd "$BACKUP_BASE_DIR"
    local backup_name=$(basename "$BACKUP_DIR")
    
    # Create encrypted archive
    tar -czf "${backup_name}.tar.gz" "$backup_name"
    
    # Encrypt the archive
    openssl enc -aes-256-cbc -salt -in "${backup_name}.tar.gz" \
                -out "${backup_name}.tar.gz.enc" \
                -pass file:"$ENCRYPTION_KEY_FILE"
    
    if [ $? -eq 0 ]; then
        # Remove unencrypted files
        rm -rf "$backup_name" "${backup_name}.tar.gz"
        success "Backup encrypted successfully"
        echo "${BACKUP_BASE_DIR}/${backup_name}.tar.gz.enc" > /tmp/agency-pro-current-backup
    else
        error "Backup encryption failed"
        return 1
    fi
}

# Upload to S3 (if configured)
upload_to_s3() {
    if [ -z "$S3_BUCKET" ]; then
        log "S3 backup not configured, skipping upload"
        return 0
    fi
    
    log "Uploading backup to S3..."
    
    local backup_file=$(cat /tmp/agency-pro-current-backup)
    local s3_key="agency-pro/$(basename "$backup_file")"
    
    if command -v aws &> /dev/null; then
        aws s3 cp "$backup_file" "s3://$S3_BUCKET/$s3_key" \
            --storage-class STANDARD_IA \
            --metadata "backup-date=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
        
        if [ $? -eq 0 ]; then
            success "Backup uploaded to S3: s3://$S3_BUCKET/$s3_key"
        else
            error "Failed to upload backup to S3"
            return 1
        fi
    else
        warning "AWS CLI not installed, skipping S3 upload"
    fi
}

# Verify backup integrity
verify_backup() {
    log "Verifying backup integrity..."
    
    local backup_file=$(cat /tmp/agency-pro-current-backup)
    
    if [[ "$backup_file" == *.enc ]]; then
        # Verify encrypted backup
        if [ -f "$ENCRYPTION_KEY_FILE" ]; then
            openssl enc -aes-256-cbc -d -in "$backup_file" \
                       -pass file:"$ENCRYPTION_KEY_FILE" | \
            tar -tzf - > /dev/null 2>&1
            
            if [ $? -eq 0 ]; then
                success "Encrypted backup integrity verified"
            else
                error "Encrypted backup integrity check failed"
                return 1
            fi
        else
            warning "Cannot verify encrypted backup without key"
        fi
    else
        # Verify unencrypted backup
        if [ -d "$backup_file" ]; then
            # Check if critical files exist
            local critical_files=(
                "database/full/$DB_NAME"
                "database/json/users.json"
                "database/json/roles.json"
                "database/metadata.json"
            )
            
            for file in "${critical_files[@]}"; do
                if [ ! -e "$backup_file/$file" ]; then
                    error "Critical backup file missing: $file"
                    return 1
                fi
            done
            
            success "Backup integrity verified"
        else
            error "Backup directory not found"
            return 1
        fi
    fi
}

# Cleanup old backups
cleanup_old_backups() {
    log "Cleaning up old backups..."
    
    # Local cleanup
    find "$BACKUP_BASE_DIR" -name "*.tar.gz.enc" -mtime +$RETENTION_DAYS -delete
    find "$BACKUP_BASE_DIR" -type d -name "20*" -mtime +$RETENTION_DAYS -exec rm -rf {} + 2>/dev/null || true
    
    local removed_count=$(find "$BACKUP_BASE_DIR" -name "*.tar.gz.enc" -mtime +$RETENTION_DAYS | wc -l)
    success "Cleaned up old local backups (retention: $RETENTION_DAYS days)"
    
    # S3 cleanup (if configured)
    if [ -n "$S3_BUCKET" ] && command -v aws &> /dev/null; then
        aws s3 ls "s3://$S3_BUCKET/agency-pro/" | \
        awk '{print $4}' | \
        while read -r file; do
            local file_date=$(echo "$file" | grep -o '[0-9]\{8\}_[0-9]\{6\}')
            if [ -n "$file_date" ]; then
                local file_timestamp=$(date -d "${file_date:0:8} ${file_date:9:2}:${file_date:11:2}:${file_date:13:2}" +%s)
                local cutoff_timestamp=$(date -d "$RETENTION_DAYS days ago" +%s)
                
                if [ "$file_timestamp" -lt "$cutoff_timestamp" ]; then
                    aws s3 rm "s3://$S3_BUCKET/agency-pro/$file"
                    log "Removed old S3 backup: $file"
                fi
            fi
        done
    fi
}

# Send notification
send_notification() {
    local status=$1
    local message=$2
    
    if [ -n "$NOTIFICATION_EMAIL" ] && command -v mail &> /dev/null; then
        local subject="[Agency Pro] Backup $status - $(date +'%Y-%m-%d %H:%M:%S')"
        
        echo "$message" | mail -s "$subject" "$NOTIFICATION_EMAIL"
        log "Notification sent to $NOTIFICATION_EMAIL"
    fi
}

# Generate backup report
generate_report() {
    local status=$1
    local backup_file=$(cat /tmp/agency-pro-current-backup 2>/dev/null || echo "N/A")
    local backup_size="N/A"
    
    if [ -f "$backup_file" ]; then
        backup_size=$(du -sh "$backup_file" | cut -f1)
    elif [ -d "$backup_file" ]; then
        backup_size=$(du -sh "$backup_file" | cut -f1)
    fi
    
    cat > "/tmp/backup-report.txt" << EOF
Agency Pro Backup Report
========================

Date: $(date +'%Y-%m-%d %H:%M:%S')
Status: $status
Backup Location: $backup_file
Backup Size: $backup_size
Retention Period: $RETENTION_DAYS days

Components Backed Up:
- Database (Full + RBAC Collections)
- Application Configuration
- Critical Application Files
- Log Files

$([ "$status" = "SUCCESS" ] && echo "✅ Backup completed successfully" || echo "❌ Backup failed - check logs")

Log File: $LOG_FILE
EOF

    cat "/tmp/backup-report.txt"
}

# Main backup function
main() {
    log "Starting Agency Pro backup process..."
    
    local start_time=$(date +%s)
    
    # Trap to handle cleanup on failure
    trap 'error "Backup process interrupted"; send_notification "FAILED" "Backup process was interrupted"; exit 1' INT TERM
    
    # Create backup structure
    create_backup_structure
    
    # Perform backups
    if ! backup_database; then
        error "Database backup failed"
        send_notification "FAILED" "Database backup failed"
        exit 1
    fi
    
    backup_application_config
    backup_application_files
    backup_logs
    
    # Encrypt if configured
    if [ -f "$ENCRYPTION_KEY_FILE" ]; then
        if ! encrypt_backup; then
            error "Backup encryption failed"
            send_notification "FAILED" "Backup encryption failed"
            exit 1
        fi
    fi
    
    # Verify backup
    if ! verify_backup; then
        error "Backup verification failed"
        send_notification "FAILED" "Backup verification failed"
        exit 1
    fi
    
    # Upload to S3
    upload_to_s3
    
    # Cleanup old backups
    cleanup_old_backups
    
    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    
    success "Backup completed successfully in ${duration}s"
    
    # Generate and send report
    local report=$(generate_report "SUCCESS")
    send_notification "SUCCESS" "$report"
    
    log "Backup process completed successfully"
}

# Script usage
usage() {
    echo "Usage: $0 [OPTIONS]"
    echo "Options:"
    echo "  --encrypt       Force encryption (requires key file)"
    echo "  --no-s3         Skip S3 upload"
    echo "  --retention N   Set retention period in days (default: 30)"
    echo "  --help          Show this help message"
}

# Parse command line arguments
FORCE_ENCRYPT=false
SKIP_S3=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --encrypt)
            FORCE_ENCRYPT=true
            shift
            ;;
        --no-s3)
            SKIP_S3=true
            S3_BUCKET=""
            shift
            ;;
        --retention)
            RETENTION_DAYS="$2"
            shift 2
            ;;
        --help)
            usage
            exit 0
            ;;
        *)
            error "Unknown option: $1"
            usage
            exit 1
            ;;
    esac
done

# Run main function
main