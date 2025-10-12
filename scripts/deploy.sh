#!/bin/bash

# Agency Pro Production Deployment Script
# Handles deployment with health checks and rollback capabilities

set -e  # Exit on any error

# Configuration
APP_NAME="agency-pro"
DEPLOY_USER="deploy"
DEPLOY_PATH="/var/www/agency-pro"
BACKUP_PATH="/var/backups/agency-pro"
LOG_FILE="/var/log/agency-pro-deploy.log"
HEALTH_CHECK_URL="http://localhost:5000/health"
HEALTH_CHECK_TIMEOUT=30
ROLLBACK_ENABLED=true

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging function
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

# Check if running as correct user
check_user() {
    if [ "$USER" != "$DEPLOY_USER" ]; then
        error "This script must be run as $DEPLOY_USER user"
        exit 1
    fi
}

# Check prerequisites
check_prerequisites() {
    log "Checking prerequisites..."
    
    # Check if Node.js is installed
    if ! command -v node &> /dev/null; then
        error "Node.js is not installed"
        exit 1
    fi
    
    # Check if npm is installed
    if ! command -v npm &> /dev/null; then
        error "npm is not installed"
        exit 1
    fi
    
    # Check if PM2 is installed
    if ! command -v pm2 &> /dev/null; then
        error "PM2 is not installed"
        exit 1
    fi
    
    # Check if MongoDB is running
    if ! pgrep mongod > /dev/null; then
        error "MongoDB is not running"
        exit 1
    fi
    
    success "Prerequisites check passed"
}

# Create backup of current deployment
create_backup() {
    log "Creating backup of current deployment..."
    
    BACKUP_DIR="$BACKUP_PATH/$(date +'%Y%m%d_%H%M%S')"
    mkdir -p "$BACKUP_DIR"
    
    if [ -d "$DEPLOY_PATH" ]; then
        cp -r "$DEPLOY_PATH" "$BACKUP_DIR/app"
        success "Backup created at $BACKUP_DIR"
        echo "$BACKUP_DIR" > /tmp/agency-pro-last-backup
    else
        warning "No existing deployment found to backup"
    fi
}

# Database backup
backup_database() {
    log "Creating database backup..."
    
    BACKUP_DIR=$(cat /tmp/agency-pro-last-backup 2>/dev/null || echo "$BACKUP_PATH/$(date +'%Y%m%d_%H%M%S')")
    mkdir -p "$BACKUP_DIR"
    
    # MongoDB backup
    mongodump --db agency-pro-prod --out "$BACKUP_DIR/db" --quiet
    
    if [ $? -eq 0 ]; then
        success "Database backup created"
    else
        error "Database backup failed"
        exit 1
    fi
}

# Stop application
stop_application() {
    log "Stopping application..."
    
    if pm2 list | grep -q "$APP_NAME"; then
        pm2 stop "$APP_NAME" || true
        pm2 delete "$APP_NAME" || true
        success "Application stopped"
    else
        warning "Application not running"
    fi
}

# Deploy new version
deploy_application() {
    log "Deploying new version..."
    
    # Create deployment directory
    mkdir -p "$DEPLOY_PATH"
    cd "$DEPLOY_PATH"
    
    # Copy application files (assuming they're in current directory)
    if [ -d "/tmp/agency-pro-deploy" ]; then
        cp -r /tmp/agency-pro-deploy/* "$DEPLOY_PATH/"
    else
        error "Deployment files not found in /tmp/agency-pro-deploy"
        exit 1
    fi
    
    # Install backend dependencies
    log "Installing backend dependencies..."
    cd "$DEPLOY_PATH/backend"
    npm ci --production --silent
    
    # Install frontend dependencies and build
    log "Building frontend..."
    cd "$DEPLOY_PATH/frontend"
    npm ci --silent
    npm run build
    
    # Copy production environment file
    if [ -f "$DEPLOY_PATH/backend/.env.production" ]; then
        cp "$DEPLOY_PATH/backend/.env.production" "$DEPLOY_PATH/backend/.env"
        success "Production environment configured"
    else
        warning "No production environment file found"
    fi
    
    success "Application deployed"
}

# Run database migrations
run_migrations() {
    log "Running database migrations..."
    
    cd "$DEPLOY_PATH/backend"
    
    # Run migrations
    node src/migrations/migrate.js up
    
    if [ $? -eq 0 ]; then
        success "Database migrations completed"
    else
        error "Database migrations failed"
        return 1
    fi
}

# Start application
start_application() {
    log "Starting application..."
    
    cd "$DEPLOY_PATH/backend"
    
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

# Health check
health_check() {
    log "Performing health check..."
    
    local attempts=0
    local max_attempts=10
    
    while [ $attempts -lt $max_attempts ]; do
        if curl -f -s --max-time $HEALTH_CHECK_TIMEOUT "$HEALTH_CHECK_URL" > /dev/null; then
            success "Health check passed"
            return 0
        fi
        
        attempts=$((attempts + 1))
        log "Health check attempt $attempts/$max_attempts failed, retrying in 5 seconds..."
        sleep 5
    done
    
    error "Health check failed after $max_attempts attempts"
    return 1
}

# Rollback function
rollback() {
    error "Deployment failed, initiating rollback..."
    
    if [ "$ROLLBACK_ENABLED" != "true" ]; then
        error "Rollback is disabled"
        exit 1
    fi
    
    BACKUP_DIR=$(cat /tmp/agency-pro-last-backup 2>/dev/null)
    
    if [ -z "$BACKUP_DIR" ] || [ ! -d "$BACKUP_DIR" ]; then
        error "No backup found for rollback"
        exit 1
    fi
    
    log "Rolling back to backup: $BACKUP_DIR"
    
    # Stop current application
    pm2 stop "$APP_NAME" || true
    pm2 delete "$APP_NAME" || true
    
    # Restore application files
    if [ -d "$BACKUP_DIR/app" ]; then
        rm -rf "$DEPLOY_PATH"
        cp -r "$BACKUP_DIR/app" "$DEPLOY_PATH"
        success "Application files restored"
    fi
    
    # Restore database
    if [ -d "$BACKUP_DIR/db" ]; then
        log "Restoring database..."
        mongorestore --db agency-pro-prod --drop "$BACKUP_DIR/db/agency-pro-prod" --quiet
        success "Database restored"
    fi
    
    # Start application
    cd "$DEPLOY_PATH/backend"
    pm2 start src/server.js --name "$APP_NAME" --env production
    pm2 save
    
    # Final health check
    if health_check; then
        success "Rollback completed successfully"
    else
        error "Rollback failed - manual intervention required"
        exit 1
    fi
}

# Cleanup old backups
cleanup_backups() {
    log "Cleaning up old backups..."
    
    # Keep only last 5 backups
    find "$BACKUP_PATH" -maxdepth 1 -type d -name "20*" | sort -r | tail -n +6 | xargs rm -rf
    
    success "Backup cleanup completed"
}

# Main deployment function
main() {
    log "Starting deployment of $APP_NAME"
    
    # Trap to handle rollback on failure
    trap 'rollback' ERR
    
    check_user
    check_prerequisites
    create_backup
    backup_database
    stop_application
    deploy_application
    
    if ! run_migrations; then
        error "Migration failed"
        exit 1
    fi
    
    start_application
    
    if ! health_check; then
        error "Health check failed"
        exit 1
    fi
    
    # Disable trap since deployment succeeded
    trap - ERR
    
    cleanup_backups
    
    success "Deployment completed successfully!"
    log "Application is running at $HEALTH_CHECK_URL"
    
    # Show application status
    pm2 status "$APP_NAME"
}

# Script usage
usage() {
    echo "Usage: $0 [OPTIONS]"
    echo "Options:"
    echo "  --no-rollback    Disable automatic rollback on failure"
    echo "  --help          Show this help message"
    echo ""
    echo "Environment variables:"
    echo "  DEPLOY_PATH     Deployment directory (default: /var/www/agency-pro)"
    echo "  BACKUP_PATH     Backup directory (default: /var/backups/agency-pro)"
    echo "  HEALTH_CHECK_URL Health check endpoint (default: http://localhost:5000/health)"
}

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --no-rollback)
            ROLLBACK_ENABLED=false
            shift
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