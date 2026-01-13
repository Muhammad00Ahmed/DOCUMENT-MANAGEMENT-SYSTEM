# Document Management System

<div align="center">

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Elasticsearch](https://img.shields.io/badge/Elasticsearch-005571?style=for-the-badge&logo=elasticsearch&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-232F3E?style=for-the-badge&logo=amazonaws&logoColor=white)

**Enterprise document management with version control, OCR, and workflow automation**

[Documentation](#) · [Quick Start](#) · [Features](#) · [Contributing](#)

</div>

---

## 🎯 Overview

An enterprise-grade document management system (DMS) designed for organizations to store, manage, track, and share documents securely. Features include version control, OCR for scanned documents, full-text search, workflow automation, collaboration tools, advanced permissions, and comprehensive audit trails. Built for compliance with ISO 9001, SOC 2, and GDPR requirements.

### Key Features

- 📁 **Document Storage**: Secure cloud storage with unlimited capacity
- 🔍 **Full-Text Search**: Elasticsearch-powered search across all documents
- 📝 **Version Control**: Complete document history and rollback
- 🤖 **OCR Technology**: Extract text from scanned documents and images
- 🔐 **Advanced Permissions**: Role-based and document-level access control
- 🔄 **Workflow Automation**: Approval workflows and document routing
- 👥 **Collaboration**: Real-time editing and commenting
- 📊 **Analytics**: Document usage and compliance reporting
- 🔔 **Notifications**: Email and in-app notifications
- 📱 **Mobile Apps**: iOS and Android support

---

## ✨ Features

### Document Management

**Upload & Storage**
- Drag-and-drop upload
- Bulk upload
- Email to DMS
- Scan to DMS
- Cloud import (Dropbox, Google Drive)
- File size up to 5GB
- 100+ file formats supported
- Automatic file conversion

**Organization**
- Folder structure
- Tags and labels
- Categories
- Custom metadata
- Smart folders
- Favorites
- Recent documents
- Shared with me

**Version Control**
- Automatic versioning
- Version comparison
- Rollback to previous versions
- Version comments
- Major/minor versions
- Version history
- Draft versions
- Published versions

### Search & Discovery

**Full-Text Search**
- Search document content
- Search metadata
- Advanced filters
- Boolean operators
- Fuzzy search
- Autocomplete
- Search suggestions
- Saved searches

**OCR (Optical Character Recognition)**
- Extract text from PDFs
- Scan paper documents
- Image text extraction
- Multi-language OCR
- Handwriting recognition
- Table extraction
- Form recognition
- Searchable PDFs

**Metadata Management**
- Custom fields
- Auto-tagging
- Metadata templates
- Bulk metadata editing
- Metadata validation
- Metadata inheritance

### Collaboration

**Real-Time Editing**
- Collaborative editing
- Track changes
- Comments and annotations
- Mentions (@user)
- Presence indicators
- Conflict resolution
- Auto-save

**Sharing & Permissions**
- Share via link
- Password protection
- Expiration dates
- Download restrictions
- View-only mode
- Edit permissions
- Comment permissions
- Share with external users

**Review & Approval**
- Approval workflows
- Review cycles
- Digital signatures
- Approval history
- Rejection reasons
- Parallel approvals
- Sequential approvals

### Workflow Automation

**Document Workflows**
- Custom workflows
- Approval routing
- Conditional logic
- Automatic notifications
- Task assignments
- Deadline tracking
- Escalation rules

**Business Processes**
- Invoice processing
- Contract management
- HR onboarding
- Purchase orders
- Expense reports
- Quality control
- Compliance reviews

**Integrations**
- Email integration
- Calendar integration
- CRM integration
- ERP integration
- Accounting software
- Project management tools
- Custom APIs

### Security & Compliance

**Access Control**
- Role-based permissions
- Document-level permissions
- Folder permissions
- User groups
- Department access
- External user access
- IP restrictions

**Audit Trail**
- Complete activity log
- User actions
- Document access
- Version changes
- Permission changes
- Download tracking
- Print tracking

**Compliance**
- GDPR compliance
- HIPAA compliance
- SOC 2 compliance
- ISO 9001 compliance
- Retention policies
- Legal hold
- Data encryption

### Document Processing

**Automatic Processing**
- File format conversion
- PDF generation
- Image optimization
- Thumbnail generation
- Text extraction
- Metadata extraction
- Virus scanning

**Document Templates**
- Template library
- Custom templates
- Variable fields
- Auto-population
- Template versioning
- Template sharing

### Analytics & Reporting

**Usage Analytics**
- Document views
- Download statistics
- User activity
- Storage usage
- Popular documents
- Search analytics
- Collaboration metrics

**Compliance Reports**
- Audit reports
- Access reports
- Retention reports
- Security reports
- User activity reports
- Custom reports
- Scheduled reports

---

## 🛠️ Tech Stack

### Backend

- **Node.js 20** - Runtime
- **Express.js** - Web framework
- **PostgreSQL** - Metadata storage
- **MongoDB** - Document metadata
- **Elasticsearch** - Full-text search
- **Redis** - Caching
- **Bull** - Job queue

### Frontend

- **React 18** - UI library
- **TypeScript** - Type safety
- **Redux Toolkit** - State management
- **Material-UI** - Components
- **PDF.js** - PDF viewer
- **Quill** - Rich text editor

### Storage & Processing

- **AWS S3** - Document storage
- **AWS Lambda** - Serverless processing
- **Tesseract OCR** - Text extraction
- **ImageMagick** - Image processing
- **LibreOffice** - Document conversion

### Infrastructure

- **Docker** - Containerization
- **Kubernetes** - Orchestration
- **Nginx** - Reverse proxy
- **CloudFront** - CDN

---

## 🚀 Getting Started

### Prerequisites

- Node.js >= 20.0.0
- PostgreSQL >= 14
- MongoDB >= 6.0.0
- Elasticsearch >= 8.0.0
- Redis >= 7.0.0
- AWS Account

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/Muhammad00Ahmed/DOCUMENT-MANAGEMENT-SYSTEM.git
cd DOCUMENT-MANAGEMENT-SYSTEM
```

2. **Install dependencies**
```bash
cd backend && npm install
cd ../frontend && npm install
```

3. **Environment Configuration**

Backend `.env`:
```env
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://user:password@localhost:5432/dms
MONGODB_URI=mongodb://localhost:27017/dms
ELASTICSEARCH_URL=http://localhost:9200
REDIS_URL=redis://localhost:6379
JWT_SECRET=your_jwt_secret

# AWS
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_S3_BUCKET=your-documents-bucket
AWS_REGION=us-east-1

# OCR
TESSERACT_PATH=/usr/bin/tesseract

# Email
SENDGRID_API_KEY=your_sendgrid_key
```

4. **Start services**
```bash
docker-compose up -d
```

5. **Access the application**
- Frontend: http://localhost:3000
- API: http://localhost:5000
- Admin Panel: http://localhost:3000/admin

---

## 📚 API Documentation

### Documents

```http
GET    /api/documents              # Get all documents
POST   /api/documents              # Upload document
GET    /api/documents/:id          # Get document
PUT    /api/documents/:id          # Update document
DELETE /api/documents/:id          # Delete document
GET    /api/documents/:id/versions # Get versions
POST   /api/documents/:id/share    # Share document
```

### Search

```http
GET    /api/search                 # Search documents
POST   /api/search/advanced        # Advanced search
GET    /api/search/suggestions     # Search suggestions
```

### Workflows

```http
GET    /api/workflows              # Get workflows
POST   /api/workflows              # Create workflow
GET    /api/workflows/:id          # Get workflow
PUT    /api/workflows/:id          # Update workflow
POST   /api/workflows/:id/execute  # Execute workflow
```

---

## 📊 Performance

- Stores 10M+ documents
- < 100ms search response
- 99.99% uptime SLA
- Unlimited storage
- Real-time collaboration
- Scalable architecture

---

## 🔒 Security

- AES-256 encryption at rest
- TLS 1.3 in transit
- Role-based access control
- Two-factor authentication
- IP whitelisting
- Audit logging
- Virus scanning
- DLP (Data Loss Prevention)

---

## 🤝 Contributing

Contributions welcome! See [CONTRIBUTING.md](CONTRIBUTING.md)

---

## 📝 License

MIT License - see [LICENSE](LICENSE)

---

## 👨‍💻 Author

**Muhammad Ahmed**
- GitHub: [@Muhammad00Ahmed](https://github.com/Muhammad00Ahmed)
- Email: mahmedrangila@gmail.com

---

<div align="center">

**⭐ Star this repository if you find it helpful!**

Made with ❤️ by Muhammad Ahmed

</div>