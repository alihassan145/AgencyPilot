# Agency Pro - Production Deployment Guide

This guide covers the complete production deployment process for Agency Pro's role-based access control system.

## Prerequisites

### System Requirements

- Ubuntu 20.04 LTS or later
- Node.js 18.x or later
- MongoDB 5.0 or later
- Redis 6.x or later (optional, for caching)
- Nginx (for reverse proxy)
- PM2 (for process management)
- SSL certificate (Let's Encrypt recommended)

### User Setup

```bash
# Create deployment user
sudo adduser deploy
sudo usermod -aG sudo deploy
sudo su - deploy

# Generate SSH key for deployment
ssh-keygen -t rsa -b 4096 -C "deploy@agency-pro.com"
```

## Installation Steps

### 1. Install Dependencies

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-5.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/5.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-5.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org

# Install Redis
sudo apt install redis-server -y

# Install Nginx
sudo apt install nginx -y

# Install PM2 globally
sudo npm install -g pm2

# Install monitoring tools
sudo apt install prometheus prometheus-node-exporter -y
```

### 2. Database Setup

```bash
# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# Create database user
mongosh
use agency-pro-prod
db.createUser({
  user: "agency-pro",
  pwd: "your-secure-password",
  roles: [
    { role: "readWrite", db: "agency-pro-prod" },
    { role: "dbAdmin", db: "agency-pro-prod" }
  ]
})
exit
```

### 3. Application Deployment

```bash
# Create application directory
sudo mkdir -p /var/www/agency-pro
sudo chown deploy:deploy /var/www/agency-pro

# Clone or copy application files
cd /var/www/agency-pro
# ... copy your application files here ...

# Set up environment
cp backend/.env.production backend/.env
# Edit backend/.env with your production values

# Install dependencies
cd backend
npm ci --production

cd ../frontend
npm ci
npm run build

# Run database migrations
cd ../backend
node src/migrations/migrate.js up
```

### 4. Process Management

```bash
# Start application with PM2
cd /var/www/agency-pro/backend
pm2 start src/server.js --name agency-pro --env production

# Save PM2 configuration
pm2 save
pm2 startup

# Enable PM2 auto-restart
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u deploy --hp /home/deploy
```

### 5. Nginx Configuration

```bash
# Create Nginx configuration
sudo nano /etc/nginx/sites-available/agency-pro
```

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Frontend
    location / {
        root /var/www/agency-pro/frontend/dist;
        try_files $uri $uri/ /index.html;

        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # API
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Health check
    location /health {
        proxy_pass http://localhost:5000;
        access_log off;
    }

    # Metrics (restrict access)
    location /metrics {
        proxy_pass http://localhost:5000;
        allow 127.0.0.1;
        allow 10.0.0.0/8;
        deny all;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/agency-pro /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 6. SSL Certificate

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Obtain SSL certificate
sudo certbot --nginx -d your-domain.com

# Set up auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

## Monitoring Setup

### 1. Prometheus Configuration

```bash
# Configure Prometheus
sudo nano /etc/prometheus/prometheus.yml
# Use the provided monitoring/prometheus.yml configuration

# Restart Prometheus
sudo systemctl restart prometheus
sudo systemctl enable prometheus
```

### 2. Grafana Setup

```bash
# Install Grafana
sudo apt-get install -y software-properties-common
sudo add-apt-repository "deb https://packages.grafana.com/oss/deb stable main"
wget -q -O - https://packages.grafana.com/gpg.key | sudo apt-key add -
sudo apt-get update
sudo apt-get install grafana

# Start Grafana
sudo systemctl start grafana-server
sudo systemctl enable grafana-server

# Import dashboard
# Use the provided monitoring/grafana-dashboard.json
```

### 3. Alertmanager Setup

```bash
# Install Alertmanager
sudo apt install prometheus-alertmanager -y

# Configure Alertmanager
sudo cp monitoring/alertmanager.yml /etc/prometheus/alertmanager.yml
sudo systemctl restart prometheus-alertmanager
sudo systemctl enable prometheus-alertmanager
```

## Backup Configuration

### 1. Automated Backups

```bash
# Copy backup script
sudo cp scripts/backup.sh /usr/local/bin/agency-pro-backup
sudo chmod +x /usr/local/bin/agency-pro-backup

# Create encryption key
sudo mkdir -p /etc/agency-pro
sudo openssl rand -base64 32 > /etc/agency-pro/backup.key
sudo chmod 600 /etc/agency-pro/backup.key

# Set up cron job
sudo crontab -e
# Add: 0 2 * * * /usr/local/bin/agency-pro-backup
```

### 2. S3 Backup (Optional)

```bash
# Install AWS CLI
sudo apt install awscli -y

# Configure AWS credentials
aws configure
# Enter your AWS credentials and region

# Set environment variables
echo "export BACKUP_S3_BUCKET=your-backup-bucket" >> ~/.bashrc
source ~/.bashrc
```

## Security Hardening

### 1. Firewall Configuration

```bash
# Configure UFW
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 'Nginx Full'
sudo ufw allow from 127.0.0.1 to any port 9090  # Prometheus
sudo ufw enable
```

### 2. Fail2Ban Setup

```bash
# Install Fail2Ban
sudo apt install fail2ban -y

# Configure Fail2Ban for Nginx
sudo nano /etc/fail2ban/jail.local
```

```ini
[nginx-http-auth]
enabled = true
filter = nginx-http-auth
logpath = /var/log/nginx/error.log
maxretry = 3
bantime = 3600

[nginx-limit-req]
enabled = true
filter = nginx-limit-req
logpath = /var/log/nginx/error.log
maxretry = 10
bantime = 600
```

### 3. System Updates

```bash
# Enable automatic security updates
sudo apt install unattended-upgrades -y
sudo dpkg-reconfigure -plow unattended-upgrades
```

## Deployment Script Usage

### Automated Deployment

```bash
# Prepare deployment files
mkdir -p /tmp/agency-pro-deploy
# Copy your application files to /tmp/agency-pro-deploy

# Run deployment script
sudo -u deploy ./scripts/deploy.sh
```

### Manual Deployment Steps

```bash
# Stop application
pm2 stop agency-pro

# Backup current version
cp -r /var/www/agency-pro /var/backups/agency-pro-$(date +%Y%m%d_%H%M%S)

# Deploy new version
# ... copy new files ...

# Run migrations
cd /var/www/agency-pro/backend
node src/migrations/migrate.js up

# Start application
pm2 start agency-pro

# Health check
curl -f http://localhost:5000/health
```

## Monitoring and Maintenance

### Health Checks

```bash
# Manual health check
./scripts/health-check.sh

# Automated health monitoring (cron)
*/5 * * * * /usr/local/bin/health-check.sh --quiet
```

### Log Management

```bash
# View application logs
pm2 logs agency-pro

# View system logs
sudo journalctl -u nginx -f
sudo journalctl -u mongod -f

# Log rotation
sudo nano /etc/logrotate.d/agency-pro
```

### Performance Monitoring

- **Grafana Dashboard**: http://your-domain.com:3000
- **Prometheus Metrics**: http://your-domain.com:9090
- **Application Health**: https://your-domain.com/health

### Backup and Recovery

```bash
# Manual backup
sudo -u deploy /usr/local/bin/agency-pro-backup

# List backups
./scripts/restore.sh --list

# Restore from backup
sudo -u deploy ./scripts/restore.sh --backup /path/to/backup
```

## Troubleshooting

### Common Issues

1. **Application won't start**

   ```bash
   pm2 logs agency-pro
   pm2 restart agency-pro
   ```

2. **Database connection issues**

   ```bash
   sudo systemctl status mongod
   mongosh --eval "db.adminCommand('ping')"
   ```

3. **High memory usage**

   ```bash
   pm2 monit
   free -h
   ```

4. **SSL certificate issues**
   ```bash
   sudo certbot certificates
   sudo nginx -t
   ```

### Emergency Procedures

1. **Rollback deployment**

   ```bash
   ./scripts/deploy.sh --rollback
   ```

2. **Restore from backup**

   ```bash
   ./scripts/restore.sh
   ```

3. **Emergency maintenance mode**

   ```bash
   # Create maintenance page
   sudo nano /var/www/maintenance.html

   # Update Nginx config to serve maintenance page
   sudo nano /etc/nginx/sites-available/agency-pro
   # Add: return 503; in server block

   sudo systemctl reload nginx
   ```

## Support and Contacts

- **System Administrator**: admin@agency-pro.com
- **Security Team**: security@agency-pro.com
- **Development Team**: dev@agency-pro.com

## Changelog

- **v1.0.0**: Initial production deployment with RBAC system
- **v1.1.0**: Added comprehensive monitoring and alerting
- **v1.2.0**: Enhanced backup and recovery procedures
