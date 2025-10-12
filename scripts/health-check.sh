#!/bin/bash

# Agency Pro Health Check Script
# Comprehensive health monitoring for production deployment

set -e

# Configuration
APP_NAME="agency-pro"
API_BASE_URL="${API_BASE_URL:-http://localhost:5000}"
HEALTH_ENDPOINT="$API_BASE_URL/health"
METRICS_ENDPOINT="$API_BASE_URL/metrics"
TIMEOUT=30
LOG_FILE="/var/log/agency-pro-health.log"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Logging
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

# Check if application is running
check_process() {
    log "Checking application process..."
    
    if pm2 list | grep -q "$APP_NAME.*online"; then
        success "Application process is running"
        return 0
    else
        error "Application process is not running"
        return 1
    fi
}

# Check HTTP endpoint
check_http_endpoint() {
    local endpoint=$1
    local description=$2
    
    log "Checking $description at $endpoint..."
    
    local response=$(curl -s -w "%{http_code}" --max-time $TIMEOUT "$endpoint" -o /tmp/health_response 2>/dev/null || echo "000")
    
    if [ "$response" = "200" ]; then
        success "$description is healthy"
        return 0
    else
        error "$description returned status code: $response"
        if [ -f /tmp/health_response ]; then
            cat /tmp/health_response | head -5
        fi
        return 1
    fi
}

# Check database connectivity
check_database() {
    log "Checking database connectivity..."
    
    # Try to connect to MongoDB
    if mongosh --eval "db.adminCommand('ping')" --quiet > /dev/null 2>&1; then
        success "Database is accessible"
        return 0
    else
        error "Database is not accessible"
        return 1
    fi
}

# Check Redis connectivity
check_redis() {
    log "Checking Redis connectivity..."
    
    local redis_url="${REDIS_URL:-redis://localhost:6379}"
    
    if redis-cli -u "$redis_url" ping > /dev/null 2>&1; then
        success "Redis is accessible"
        return 0
    else
        warning "Redis is not accessible (may not be required)"
        return 0  # Don't fail health check for Redis
    fi
}

# Check disk space
check_disk_space() {
    log "Checking disk space..."
    
    local usage=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
    local threshold=85
    
    if [ "$usage" -lt "$threshold" ]; then
        success "Disk usage is $usage% (threshold: $threshold%)"
        return 0
    else
        error "Disk usage is $usage% (exceeds threshold: $threshold%)"
        return 1
    fi
}

# Check memory usage
check_memory() {
    log "Checking memory usage..."
    
    local memory_info=$(free | grep Mem)
    local total=$(echo $memory_info | awk '{print $2}')
    local used=$(echo $memory_info | awk '{print $3}')
    local usage=$((used * 100 / total))
    local threshold=85
    
    if [ "$usage" -lt "$threshold" ]; then
        success "Memory usage is $usage% (threshold: $threshold%)"
        return 0
    else
        warning "Memory usage is $usage% (exceeds threshold: $threshold%)"
        return 0  # Don't fail for memory, just warn
    fi
}

# Check application logs for errors
check_logs() {
    log "Checking application logs for recent errors..."
    
    local error_count=$(pm2 logs "$APP_NAME" --lines 100 --nostream 2>/dev/null | grep -i "error\|exception\|fatal" | wc -l)
    
    if [ "$error_count" -eq 0 ]; then
        success "No recent errors found in logs"
        return 0
    elif [ "$error_count" -lt 5 ]; then
        warning "Found $error_count recent errors in logs"
        return 0
    else
        error "Found $error_count recent errors in logs (threshold: 5)"
        return 1
    fi
}

# Check API endpoints
check_api_endpoints() {
    log "Checking critical API endpoints..."
    
    local endpoints=(
        "/api/auth/me:Authentication endpoint"
        "/api/roles:Role management endpoint"
        "/api/users:User management endpoint"
    )
    
    local failed=0
    
    for endpoint_info in "${endpoints[@]}"; do
        IFS=':' read -r endpoint description <<< "$endpoint_info"
        
        if ! check_http_endpoint "$API_BASE_URL$endpoint" "$description"; then
            failed=$((failed + 1))
        fi
    done
    
    if [ "$failed" -eq 0 ]; then
        success "All API endpoints are healthy"
        return 0
    else
        error "$failed API endpoints failed health check"
        return 1
    fi
}

# Check SSL certificate (if HTTPS)
check_ssl_certificate() {
    if [[ "$API_BASE_URL" == https* ]]; then
        log "Checking SSL certificate..."
        
        local domain=$(echo "$API_BASE_URL" | sed 's|https://||' | sed 's|/.*||')
        local expiry_date=$(echo | openssl s_client -servername "$domain" -connect "$domain:443" 2>/dev/null | openssl x509 -noout -dates | grep notAfter | cut -d= -f2)
        local expiry_timestamp=$(date -d "$expiry_date" +%s)
        local current_timestamp=$(date +%s)
        local days_until_expiry=$(( (expiry_timestamp - current_timestamp) / 86400 ))
        
        if [ "$days_until_expiry" -gt 30 ]; then
            success "SSL certificate is valid for $days_until_expiry days"
            return 0
        elif [ "$days_until_expiry" -gt 7 ]; then
            warning "SSL certificate expires in $days_until_expiry days"
            return 0
        else
            error "SSL certificate expires in $days_until_expiry days"
            return 1
        fi
    else
        log "Skipping SSL check (HTTP endpoint)"
        return 0
    fi
}

# Generate health report
generate_report() {
    local status=$1
    local timestamp=$(date +'%Y-%m-%d %H:%M:%S')
    
    cat > /tmp/health_report.json << EOF
{
  "timestamp": "$timestamp",
  "status": "$status",
  "checks": {
    "process": $(check_process && echo "true" || echo "false"),
    "http": $(check_http_endpoint "$HEALTH_ENDPOINT" "Health endpoint" && echo "true" || echo "false"),
    "database": $(check_database && echo "true" || echo "false"),
    "redis": $(check_redis && echo "true" || echo "false"),
    "disk": $(check_disk_space && echo "true" || echo "false"),
    "memory": $(check_memory && echo "true" || echo "false"),
    "logs": $(check_logs && echo "true" || echo "false"),
    "api": $(check_api_endpoints && echo "true" || echo "false"),
    "ssl": $(check_ssl_certificate && echo "true" || echo "false")
  }
}
EOF
    
    if [ "$status" = "healthy" ]; then
        success "Health report generated: /tmp/health_report.json"
    else
        error "Health report generated: /tmp/health_report.json"
    fi
}

# Main health check function
main() {
    log "Starting comprehensive health check for $APP_NAME"
    
    local failed_checks=0
    
    # Run all health checks
    check_process || failed_checks=$((failed_checks + 1))
    check_http_endpoint "$HEALTH_ENDPOINT" "Health endpoint" || failed_checks=$((failed_checks + 1))
    check_database || failed_checks=$((failed_checks + 1))
    check_redis || true  # Redis failure doesn't count
    check_disk_space || failed_checks=$((failed_checks + 1))
    check_memory || true  # Memory warning doesn't count
    check_logs || failed_checks=$((failed_checks + 1))
    check_api_endpoints || failed_checks=$((failed_checks + 1))
    check_ssl_certificate || failed_checks=$((failed_checks + 1))
    
    # Determine overall status
    if [ "$failed_checks" -eq 0 ]; then
        success "All health checks passed!"
        generate_report "healthy"
        exit 0
    else
        error "$failed_checks health check(s) failed"
        generate_report "unhealthy"
        exit 1
    fi
}

# Script usage
usage() {
    echo "Usage: $0 [OPTIONS]"
    echo "Options:"
    echo "  --url URL       API base URL (default: http://localhost:5000)"
    echo "  --timeout SEC   Request timeout in seconds (default: 30)"
    echo "  --quiet         Suppress output except errors"
    echo "  --help          Show this help message"
}

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --url)
            API_BASE_URL="$2"
            HEALTH_ENDPOINT="$API_BASE_URL/health"
            shift 2
            ;;
        --timeout)
            TIMEOUT="$2"
            shift 2
            ;;
        --quiet)
            exec > /dev/null 2>&1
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