# Contact Form Backend

A Node.js + Express backend for handling contact form submissions with Brevo SMTP and TeleCRM integration.

## Features

- Form validation
- Email notifications via Brevo SMTP
- TeleCRM API integration
- Environment-based configuration
- Error handling and logging
- Health check endpoint

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Brevo SMTP credentials
- TeleCRM API key (optional)

## Setup

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn
   ```

3. **Configure environment variables**
   Copy `.env.example` to `.env` and update with your credentials:
   ```bash
   cp .env.example .env
   ```

4. **Update .env file**
   ```env
   # Server Configuration
   PORT=5000
   NODE_ENV=development

   # Brevo SMTP Configuration
   BREVO_SMTP_HOST=smtp-relay.brevo.com
   BREVO_SMTP_PORT=587
   BREVO_SMTP_SECURE=false
   BREVO_SMTP_USER=your_brevo_username
   BREVO_SMTP_PASS=your_brevo_password

   # Email Configuration
   EMAIL_FROM=your_email@example.com
   EMAIL_FROM_NAME="Your Name"
   EMAIL_TO=recipient@example.com

  # TeleCRM Configuration (optional)
  TELECRM_API_KEY=your_telecrm_api_key
  TELECRM_ENTERPRISE_ID=your_enterprise_id
  # Optional: override the default autoupdatelead endpoint
  TELECRM_API_URL=https://api.telecrm.in
   ```

  When `TELECRM_API_URL` is omitted, the backend automatically sends data to `https://api.telecrm.in/enterprise/<TELECRM_ENTERPRISE_ID>/autoupdatelead`, matching the PHP integration you used previously. If you provide only the base domain (e.g. `https://api.telecrm.in`), the backend appends `/enterprise/<ID>/autoupdatelead` for you. Only set the full path when TeleCRM gives you a different endpoint.

## Running the Application

### Development
```bash
npm run dev
# or
yarn dev
```

The server will start on `http://localhost:5000`

### Production
```bash
npm start
# or
yarn start
```

## API Endpoints

### Submit Contact Form
```
POST /api/contact
```

**Request Body**
```json
{
  "full_name": "John Doe",
  "email": "john@example.com",
  "phone_number": "+1234567890",
  "message": "Hello, this is a test message."
}
```

**Success Response (200)**
```json
{
  "success": true,
  "message": "Thank you for your message! We will get back to you soon."
}
```

**Error Response (400 - Validation Error)**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Please enter a valid email address"
    }
  ]
}
```

### Health Check
```
GET /api/contact/health
```

**Success Response (200)**
```json
{
  "status": "ok",
  "timestamp": "2023-11-13T10:30:00.000Z",
  "environment": "development"
}
```

## Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| PORT | Port to run the server | No | 5000 |
| NODE_ENV | Environment (development/production) | No | development |
| BREVO_SMTP_HOST | Brevo SMTP host | Yes | - |
| BREVO_SMTP_PORT | Brevo SMTP port | Yes | - |
| BREVO_SMTP_SECURE | Use TLS | No | false |
| BREVO_SMTP_USER | Brevo SMTP username | Yes | - |
| BREVO_SMTP_PASS | Brevo SMTP password | Yes | - |
| EMAIL_FROM | Sender email address | Yes | - |
| EMAIL_FROM_NAME | Sender name | Yes | - |
| EMAIL_TO | Recipient email address | Yes | - |
| TELECRM_API_KEY | TeleCRM API key | No | - |
| TELECRM_ENTERPRISE_ID | TeleCRM Enterprise ID | No | - |
| TELECRM_API_URL | Override for TeleCRM endpoint | No | https://api.telecrm.in/enterprise/<ENTERPRISE_ID>/autoupdatelead |

## Error Handling

All errors are logged to the console in development mode. In production, detailed error messages are hidden from the client for security reasons.

## Testing

To run tests:
```bash
npm test
# or
yarn test
```

## Deployment

For production deployment, make sure to:
1. Set `NODE_ENV=production`
2. Configure a reverse proxy (Nginx, Apache)
3. Set up process management (PM2, systemd)
4. Configure SSL/TLS
5. Set appropriate file permissions

## License

MIT
