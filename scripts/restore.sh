#!/bin/bash

# Agency Pro Restore Script
# Comprehensive restore solution for role and permission data

set -e

# Configuration
APP_NAME="agency-pro"
BACKUP_BASE_DIR="/var/backups/agency-pro"
DB_NAME="agency-pro-prod"
LOG_FILE="/var/log/agency-pro-restore.log"
ENCRYPTION_KEY_FILE="/etc/agency-pro/backup.key"
APP_PATH="/var/www/agency-pro"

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

# List available backups
list_backups() {
    log "Available backups:"
    echo
    
    # Local backups
    echo "Local Backups:"
    echo "=============="
    
    local backups=($(find "$BACKUP_BASE_DIR" -name "*.tar.gz.enc" -o -type d -name "20*" | sort -r))
    
    if [ ${#backups[@]} -eq 0 ]; then
        echo "No local backups found"
    else
        for i in "${!backups[@]}"; do
            local backup="${backups[$i]}"
            local backup_name=$(basename "$backup")
            local backup_date=""
            local backup_size=""
            
            # Extract date from backup name
            if [[ "$backup_name" =~ ([0-9]{8}_[0-9]{6}) ]]; then
                backup_date="${BASH_REMATCH[1]}"
                backup_date="${backup_date:0:4}-${backup_date:4:2}-${backup_date:6:2} ${backup_date:9:2}:${backup_date:11:2}:${backup_date:13:2}"
            fi
            
            # Get backup size
            if [ -f "$backup" ]; then
                backup_size=$(du -sh "$backup" | cut -f1)
            elif [ -d "$backup" ]; then
                backup_size=$(du -sh "$backup" | cut -f1)
            fi
            
            printf "%2d. %s (%s) - %s\n" $((i+1)) "$backup_name" "$backup_date" "$backup_size"
        done
    fi
    
    echo
}

# Select backup interactively
select_backup() {
    list_backups
    
    local backups=($(find "$BACKUP_BASE_DIR" -name "*.tar.gz.enc" -o -type d -name "20*" | sort -r))
    
    if [ ${#backups[@]} -eq 0 ]; then
        error "No backups available for restore"
        exit 1
    fi
    
    echo -n "Select backup number (1-${#backups[@]}): "
    read -r selection
    
    if [[ "$selection" =~ ^[0-9]+$ ]] && [ "$selection" -ge 1 ] && [ "$selection" -le ${#backups[@]} ]; then
        SELECTED_BACKUP="${backups[$((selection-1))]}"
        log "Selected backup: $SELECTED_BACKUP"
    else
        error "Invalid selection"
        exit 1
    fi
}

# Decrypt backup if needed
decrypt_backup() {
    if [[ "$SELECTED_BACKUP" == *.enc ]]; then
        log "Decrypting backup..."
        
        if [ ! -f "$ENCRYPTION_KEY_FILE" ]; then
            error "Encryption key file not found: $ENCRYPTION_KEY_FILE"
            exit 1
        fi
        
        local encrypted_file="$SELECTED_BACKUP"
        local decrypted_file="${encrypted_file%.enc}"
        local extract_dir="/tmp/agency-pro-restore-$(date +%s)"
        
        # Decrypt
        openssl enc -aes-256-cbc -d -in "$encrypted_file" \
                   -out "$decrypted_file" \
                   -pass file:"$ENCRYPTION_KEY_FILE"
        
        if [ $? -ne 0 ]; then
            error "Failed to decrypt backup"
            exit 1
        fi
        
        # Extract
        mkdir -p "$extract_dir"
        tar -xzf "$decrypted_file" -C "$extract_dir"
        
        # Find the extracted directory
        RESTORE_DIR=$(find "$extract_dir" -type d -name "20*" | head -1)
        
        if [ -z "$RESTORE_DIR" ]; then
            error "Could not find extracted backup directory"
            exit 1
        fi
        
        # Cleanup decrypted file
        rm -f "$decrypted_file"
        
        success "Backup decrypted and extracted to: $RESTORE_DIR"
    else
        RESTORE_DIR="$SELECTED_BACKUP"
        log "Using unencrypted backup: $RESTORE_DIR"
    fi
}

# Verify backup integrity
verify_backup_integrity() {
    log "Verifying backup integrity..."
    
    # Check if critical directories exist
    local critical_dirs=("database" "config")
    
    for dir in "${critical_dirs[@]}"; do
        if [ ! -d "$RESTORE_DIR/$dir" ]; then
            error "Critical backup directory missing: $dir"
            exit 1
        fi
    done
    
    # Check if critical files exist
    local critical_files=(
        "database/metadata.json"
        "database/full/$DB_NAME"
    )
    
    for file in "${critical_files[@]}"; do
        if [ ! -e "$RESTORE_DIR/$file" ]; then
            error "Critical backup file missing: $file"
            exit 1
        fi
    done
    
    # Verify metadata
    if [ -f "$RESTORE_DIR/database/metadata.json" ]; then
        local backup_db_name=$(jq -r '.database_name' "$RESTORE_DIR/database/metadata.json" 2>/dev/null)
        if [ "$backup_db_name" != "$DB_NAME" ]; then
            warning "Database name mismatch: expected $DB_NAME, found $backup_db_name"
        fi
    fi
    
    success "Backup integrity verified"
}

# Stop application
stop_application() {
    log "Stopping application..."
    
    if pm2 list | grep -q "$APP_NAME"; then
        pm2 stop "$APP_NAME" || true
        success "Application stopped"
    else
        log "Application not running"
    fi
}

# Create pre-restore backup
create_pre_restore_backup() {
    log "Creating pre-restore backup of current state..."
    
    local pre_restore_dir="$BACKUP_BASE_DIR/pre-restore-$(date +'%Y%m%d_%H%M%S')"
    mkdir -p "$pre_restore_dir/database"
    
    # Backup current database
    mongodump --db "$DB_NAME" --out "$pre_restore_dir/database" --quiet
    
    # Backup current application files
    if [ -d "$APP_PATH" ]; then
        cp -r "$APP_PATH" "$pre_restore_dir/application"
    fi
    
    success "Pre-restore backup created: $pre_restore_dir"
    echo "$pre_restore_dir" > /tmp/agency-pro-pre-restore-backup
}

# Restore database
restore_database() {
    log "Restoring database..."
    
    local db_restore_dir="$RESTORE_DIR/database"
    
    # Check restore method preference
    echo "Database restore options:"
    echo "1. Full restore (complete database replacement)"
    echo "2. RBAC-only restore (roles, users, departments, audit logs only)"
    echo "3. Selective restore (choose specific collections)"
    echo -n "Select restore method (1-3): "
    read -r restore_method
    
    case $restore_method in
        1)
            restore_full_database "$db_restore_dir"
            ;;
        2)
            restore_rbac_only "$db_restore_dir"
            ;;
        3)
            restore_selective "$db_restore_dir"
            ;;
        *)
            error "Invalid restore method"
            exit 1
            ;;
    esac
}

# Full database restore
restore_full_database() {
    local db_restore_dir="$1"
    
    log "Performing full database restore..."
    
    # Drop existing database
    echo -n "This will completely replace the current database. Continue? (y/N): "
    read -r confirm
    
    if [[ "$confirm" != "y" && "$confirm" != "Y" ]]; then
        log "Database restore cancelled"
        return 1
    fi
    
    # Drop and restore
    mongosh "$DB_NAME" --eval "db.dropDatabase()" --quiet
    mongorestore --db "$DB_NAME" "$db_restore_dir/full/$DB_NAME" --quiet
    
    if [ $? -eq 0 ]; then
        success "Full database restore completed"
    else
        error "Full database restore failed"
        return 1
    fi
}

# RBAC-only restore
restore_rbac_only() {
    local db_restore_dir="$1"
    
    log "Performing RBAC-only restore..."
    
    local rbac_collections=("users" "roles" "departments" "auditlogs")
    
    for collection in "${rbac_collections[@]}"; do
        log "Restoring collection: $collection"
        
        # Drop existing collection
        mongosh "$DB_NAME" --eval "db.$collection.drop()" --quiet
        
        # Restore from BSON if available, otherwise from JSON
        if [ -d "$db_restore_dir/bson/$DB_NAME" ]; then
            mongorestore --db "$DB_NAME" --collection "$collection" \
                        "$db_restore_dir/bson/$DB_NAME/$collection.bson" --quiet
        elif [ -f "$db_restore_dir/json/$collection.json" ]; then
            mongoimport --db "$DB_NAME" --collection "$collection" \
                       --file "$db_restore_dir/json/$collection.json" \
                       --jsonArray --quiet
        else
            warning "No backup found for collection: $collection"
            continue
        fi
        
        if [ $? -eq 0 ]; then
            success "Collection $collection restored"
        else
            error "Failed to restore collection $collection"
        fi
    done
}

# Selective restore
restore_selective() {
    local db_restore_dir="$1"
    
    log "Available collections for restore:"
    
    # List available collections
    local collections=()
    if [ -d "$db_restore_dir/bson/$DB_NAME" ]; then
        collections+=($(ls "$db_restore_dir/bson/$DB_NAME"/*.bson 2>/dev/null | xargs -n1 basename | sed 's/.bson$//' || true))
    fi
    if [ -d "$db_restore_dir/json" ]; then
        collections+=($(ls "$db_restore_dir/json"/*.json 2>/dev/null | xargs -n1 basename | sed 's/.json$//' || true))
    fi
    
    # Remove duplicates and sort
    collections=($(printf '%s\n' "${collections[@]}" | sort -u))
    
    if [ ${#collections[@]} -eq 0 ]; then
        error "No collections found in backup"
        return 1
    fi
    
    # Display collections
    for i in "${!collections[@]}"; do
        printf "%2d. %s\n" $((i+1)) "${collections[$i]}"
    done
    
    echo -n "Select collections to restore (comma-separated numbers): "
    read -r selections
    
    # Parse selections
    IFS=',' read -ra selected_indices <<< "$selections"
    
    for index in "${selected_indices[@]}"; do
        index=$(echo "$index" | tr -d ' ')
        if [[ "$index" =~ ^[0-9]+$ ]] && [ "$index" -ge 1 ] && [ "$index" -le ${#collections[@]} ]; then
            local collection="${collections[$((index-1))]}"
            
            log "Restoring collection: $collection"
            
            # Drop existing collection
            mongosh "$DB_NAME" --eval "db.$collection.drop()" --quiet
            
            # Restore
            if [ -f "$db_restore_dir/bson/$DB_NAME/$collection.bson" ]; then
                mongorestore --db "$DB_NAME" --collection "$collection" \
                            "$db_restore_dir/bson/$DB_NAME/$collection.bson" --quiet
            elif [ -f "$db_restore_dir/json/$collection.json" ]; then
                mongoimport --db "$DB_NAME" --collection "$collection" \
                           --file "$db_restore_dir/json/$collection.json" \
                           --jsonArray --quiet
            fi
            
            if [ $? -eq 0 ]; then
                success "Collection $collection restored"
            else
                error "Failed to restore collection $collection"
            fi
        else
            warning "Invalid selection: $index"
        fi
    done
}

# Restore application configuration
restore_application_config() {
    log "Restoring application configuration..."
    
    local config_restore_dir="$RESTORE_DIR/config"
    
    if [ ! -d "$config_restore_dir" ]; then
        warning "No configuration backup found"
        return 0
    fi
    
    echo -n "Restore application configuration? (y/N): "
    read -r confirm
    
    if [[ "$confirm" != "y" && "$confirm" != "Y" ]]; then
        log "Configuration restore skipped"
        return 0
    fi
    
    # Restore environment files
    if [ -f "$config_restore_dir/backend.env" ]; then
        cp "$config_restore_dir/backend.env" "$APP_PATH/backend/.env"
        success "Backend environment restored"
    fi
    
    if [ -f "$config_restore_dir/frontend.env" ]; then
        cp "$config_restore_dir/frontend.env" "$APP_PATH/frontend/.env"
        success "Frontend environment restored"
    fi
    
    # Restore PM2 configuration
    if [ -f "$config_restore_dir/pm2-processes.json" ]; then
        cp "$config_restore_dir/pm2-processes.json" ~/.pm2/dump.pm2
        success "PM2 configuration restored"
    fi
    
    success "Application configuration restored"
}

# Restore application files
restore_application_files() {
    log "Restoring application files..."
    
    local app_restore_dir="$RESTORE_DIR/application"
    
    if [ ! -d "$app_restore_dir" ]; then
        warning "No application files backup found"
        return 0
    fi
    
    echo -n "Restore application files? This will overwrite current files. (y/N): "
    read -r confirm
    
    if [[ "$confirm" != "y" && "$confirm" != "Y" ]]; then
        log "Application files restore skipped"
        return 0
    fi
    
    # Create backup of current files
    if [ -d "$APP_PATH" ]; then
        mv "$APP_PATH" "${APP_PATH}.backup.$(date +%s)"
    fi
    
    # Restore files
    cp -r "$app_restore_dir" "$APP_PATH"
    
    # Set proper permissions
    chown -R deploy:deploy "$APP_PATH" 2>/dev/null || true
    
    success "Application files restored"
}

# Start application
start_application() {
    log "Starting application..."
    
    cd "$APP_PATH/backend"
    
    # Install dependencies
    log "Installing dependencies..."
    npm ci --production --silent
    
    # Start with PM2
    pm2 start src/server.js --name "$APP_NAME" --env production
    pm2 save
    
    if [ $? -eq 0 ]; then
        success "Application started"
    else
        error "Failed to start application"
        return 1
    fi
}

# Verify restore
verify_restore() {
    log "Verifying restore..."
    
    # Check database
    local user_count=$(mongosh "$DB_NAME" --eval "db.users.countDocuments()" --quiet)
    local role_count=$(mongosh "$DB_NAME" --eval "db.roles.countDocuments()" --quiet)
    
    log "Database verification:"
    log "  Users: $user_count"
    log "  Roles: $role_count"
    
    # Check application
    sleep 5
    if curl -f -s --max-time 10 "http://localhost:5000/health" > /dev/null; then
        success "Application health check passed"
    else
        warning "Application health check failed"
    fi
    
    success "Restore verification completed"
}

# Cleanup temporary files
cleanup() {
    log "Cleaning up temporary files..."
    
    # Remove temporary restore directory if it was created
    if [[ "$RESTORE_DIR" == /tmp/* ]]; then
        rm -rf "$(dirname "$RESTORE_DIR")"
    fi
    
    success "Cleanup completed"
}

# Main restore function
main() {
    log "Starting Agency Pro restore process..."
    
    local start_time=$(date +%s)
    
    # Trap to handle cleanup on exit
    trap cleanup EXIT
    
    # Select backup
    if [ -z "$SELECTED_BACKUP" ]; then
        select_backup
    fi
    
    # Decrypt if needed
    decrypt_backup
    
    # Verify backup
    verify_backup_integrity
    
    # Stop application
    stop_application
    
    # Create pre-restore backup
    create_pre_restore_backup
    
    # Restore components
    if ! restore_database; then
        error "Database restore failed"
        exit 1
    fi
    
    restore_application_config
    restore_application_files
    
    # Start application
    start_application
    
    # Verify restore
    verify_restore
    
    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    
    success "Restore completed successfully in ${duration}s"
    
    log "Restore process completed successfully"
    log "Pre-restore backup available at: $(cat /tmp/agency-pro-pre-restore-backup 2>/dev/null || echo 'N/A')"
}

# Script usage
usage() {
    echo "Usage: $0 [OPTIONS] [BACKUP_PATH]"
    echo "Options:"
    echo "  --list          List available backups and exit"
    echo "  --backup PATH   Specify backup to restore"
    echo "  --help          Show this help message"
    echo ""
    echo "If no backup path is specified, interactive selection will be used."
}

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --list)
            list_backups
            exit 0
            ;;
        --backup)
            SELECTED_BACKUP="$2"
            if [ ! -e "$SELECTED_BACKUP" ]; then
                error "Backup not found: $SELECTED_BACKUP"
                exit 1
            fi
            shift 2
            ;;
        --help)
            usage
            exit 0
            ;;
        *)
            if [ -z "$SELECTED_BACKUP" ] && [ -e "$1" ]; then
                SELECTED_BACKUP="$1"
            else
                error "Unknown option or invalid backup path: $1"
                usage
                exit 1
            fi
            shift
            ;;
    esac
done

# Run main function
main