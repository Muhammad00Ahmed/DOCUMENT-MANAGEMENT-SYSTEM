const express = require('express');
const multer = require('multer');
const AWS = require('aws-sdk');
const Tesseract = require('tesseract.js');
const { Client } = require('@elastic/elasticsearch');
const Document = require('../models/Document');
const { authenticate, authorize } = require('../middleware/auth');
const crypto = require('crypto');
const path = require('path');

const router = express.Router();

// Configure AWS S3
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION
});

// Configure Elasticsearch
const esClient = new Client({
  node: process.env.ELASTICSEARCH_URL
});

// Configure multer for file upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 * 1024 // 5GB
  },
  fileFilter: (req, file, cb) => {
    // Allow all file types
    cb(null, true);
  }
});

// Upload document
router.post('/', authenticate, upload.single('file'), async (req, res) => {
  try {
    const { folderId, tags, metadata, description } = req.body;
    const file = req.file;
    
    if (!file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }
    
    // Generate unique file key
    const fileKey = `${Date.now()}-${crypto.randomBytes(16).toString('hex')}${path.extname(file.originalname)}`;
    
    // Upload to S3
    const s3Params = {
      Bucket: process.env.AWS_S3_BUCKET,
      Key: fileKey,
      Body: file.buffer,
      ContentType: file.mimetype,
      ServerSideEncryption: 'AES256',
      Metadata: {
        uploadedBy: req.user.id,
        originalName: file.originalname
      }
    };
    
    const s3Upload = await s3.upload(s3Params).promise();
    
    // Extract text for indexing
    let extractedText = '';
    if (file.mimetype.includes('image') || file.mimetype === 'application/pdf') {
      extractedText = await extractTextFromFile(file.buffer, file.mimetype);
    }
    
    // Create document record
    const document = await Document.create({
      name: file.originalname,
      description,
      fileKey,
      s3Url: s3Upload.Location,
      mimeType: file.mimetype,
      size: file.size,
      folderId,
      tags: tags ? JSON.parse(tags) : [],
      metadata: metadata ? JSON.parse(metadata) : {},
      extractedText,
      uploadedBy: req.user.id,
      version: 1,
      versions: [{
        version: 1,
        fileKey,
        s3Url: s3Upload.Location,
        size: file.size,
        uploadedBy: req.user.id,
        uploadedAt: new Date(),
        comment: 'Initial upload'
      }]
    });
    
    // Index in Elasticsearch
    await indexDocument(document);
    
    // Log activity
    await logActivity(req.user.id, 'upload', document._id);
    
    res.status(201).json({
      success: true,
      data: document,
      message: 'Document uploaded successfully'
    });
  } catch (error) {
    console.error('Error uploading document:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading document'
    });
  }
});

// Get all documents
router.get('/', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 20, folderId, tags, search, sortBy = 'createdAt', order = 'desc' } = req.query;
    
    const query = { deletedAt: null };
    
    // Filter by folder
    if (folderId) {
      query.folderId = folderId;
    }
    
    // Filter by tags
    if (tags) {
      query.tags = { $in: JSON.parse(tags) };
    }
    
    // Search
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { extractedText: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Check permissions
    query.$or = [
      { uploadedBy: req.user.id },
      { 'permissions.users': req.user.id },
      { 'permissions.public': true }
    ];
    
    const documents = await Document.find(query)
      .select('-extractedText -versions')
      .populate('uploadedBy', 'firstName lastName email')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ [sortBy]: order === 'desc' ? -1 : 1 })
      .exec();
    
    const count = await Document.countDocuments(query);
    
    res.json({
      success: true,
      data: documents,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    });
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching documents'
    });
  }
});

// Get single document
router.get('/:id', authenticate, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate('uploadedBy', 'firstName lastName email')
      .populate('versions.uploadedBy', 'firstName lastName')
      .exec();
    
    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }
    
    // Check permissions
    if (!hasPermission(req.user, document, 'view')) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    // Log view
    await logActivity(req.user.id, 'view', document._id);
    
    res.json({
      success: true,
      data: document
    });
  } catch (error) {
    console.error('Error fetching document:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching document'
    });
  }
});

// Download document
router.get('/:id/download', authenticate, async (req, res) => {
  try {
    const { version } = req.query;
    
    const document = await Document.findById(req.params.id);
    
    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }
    
    // Check permissions
    if (!hasPermission(req.user, document, 'download')) {
      return res.status(403).json({
        success: false,
        message: 'Download not allowed'
      });
    }
    
    // Get file key
    let fileKey = document.fileKey;
    if (version) {
      const versionDoc = document.versions.find(v => v.version === parseInt(version));
      if (versionDoc) {
        fileKey = versionDoc.fileKey;
      }
    }
    
    // Generate signed URL
    const signedUrl = s3.getSignedUrl('getObject', {
      Bucket: process.env.AWS_S3_BUCKET,
      Key: fileKey,
      Expires: 3600, // 1 hour
      ResponseContentDisposition: `attachment; filename="${document.name}"`
    });
    
    // Log download
    await logActivity(req.user.id, 'download', document._id);
    
    res.json({
      success: true,
      downloadUrl: signedUrl
    });
  } catch (error) {
    console.error('Error downloading document:', error);
    res.status(500).json({
      success: false,
      message: 'Error downloading document'
    });
  }
});

// Update document
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { name, description, tags, metadata, folderId } = req.body;
    
    const document = await Document.findById(req.params.id);
    
    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }
    
    // Check permissions
    if (!hasPermission(req.user, document, 'edit')) {
      return res.status(403).json({
        success: false,
        message: 'Edit not allowed'
      });
    }
    
    // Update fields
    if (name) document.name = name;
    if (description) document.description = description;
    if (tags) document.tags = tags;
    if (metadata) document.metadata = { ...document.metadata, ...metadata };
    if (folderId) document.folderId = folderId;
    
    document.updatedBy = req.user.id;
    await document.save();
    
    // Update Elasticsearch index
    await indexDocument(document);
    
    // Log activity
    await logActivity(req.user.id, 'update', document._id);
    
    res.json({
      success: true,
      data: document,
      message: 'Document updated successfully'
    });
  } catch (error) {
    console.error('Error updating document:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating document'
    });
  }
});

// Upload new version
router.post('/:id/versions', authenticate, upload.single('file'), async (req, res) => {
  try {
    const { comment } = req.body;
    const file = req.file;
    
    if (!file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }
    
    const document = await Document.findById(req.params.id);
    
    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }
    
    // Check permissions
    if (!hasPermission(req.user, document, 'edit')) {
      return res.status(403).json({
        success: false,
        message: 'Edit not allowed'
      });
    }
    
    // Generate unique file key
    const fileKey = `${Date.now()}-${crypto.randomBytes(16).toString('hex')}${path.extname(file.originalname)}`;
    
    // Upload to S3
    const s3Upload = await s3.upload({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: fileKey,
      Body: file.buffer,
      ContentType: file.mimetype,
      ServerSideEncryption: 'AES256'
    }).promise();
    
    // Extract text
    let extractedText = '';
    if (file.mimetype.includes('image') || file.mimetype === 'application/pdf') {
      extractedText = await extractTextFromFile(file.buffer, file.mimetype);
    }
    
    // Add new version
    const newVersion = document.version + 1;
    document.versions.push({
      version: newVersion,
      fileKey,
      s3Url: s3Upload.Location,
      size: file.size,
      uploadedBy: req.user.id,
      uploadedAt: new Date(),
      comment: comment || `Version ${newVersion}`
    });
    
    // Update current version
    document.version = newVersion;
    document.fileKey = fileKey;
    document.s3Url = s3Upload.Location;
    document.size = file.size;
    document.extractedText = extractedText;
    
    await document.save();
    
    // Update index
    await indexDocument(document);
    
    // Log activity
    await logActivity(req.user.id, 'new_version', document._id);
    
    res.json({
      success: true,
      data: document,
      message: 'New version uploaded successfully'
    });
  } catch (error) {
    console.error('Error uploading version:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading version'
    });
  }
});

// Delete document (soft delete)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    
    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }
    
    // Check permissions
    if (!hasPermission(req.user, document, 'delete')) {
      return res.status(403).json({
        success: false,
        message: 'Delete not allowed'
      });
    }
    
    document.deletedAt = new Date();
    document.deletedBy = req.user.id;
    await document.save();
    
    // Remove from Elasticsearch
    await esClient.delete({
      index: 'documents',
      id: document._id.toString()
    });
    
    // Log activity
    await logActivity(req.user.id, 'delete', document._id);
    
    res.json({
      success: true,
      message: 'Document deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting document'
    });
  }
});

// Helper functions
async function extractTextFromFile(buffer, mimeType) {
  try {
    if (mimeType.includes('image')) {
      const result = await Tesseract.recognize(buffer, 'eng');
      return result.data.text;
    }
    // Add PDF text extraction here
    return '';
  } catch (error) {
    console.error('Error extracting text:', error);
    return '';
  }
}

async function indexDocument(document) {
  try {
    await esClient.index({
      index: 'documents',
      id: document._id.toString(),
      document: {
        name: document.name,
        description: document.description,
        content: document.extractedText,
        tags: document.tags,
        metadata: document.metadata,
        uploadedBy: document.uploadedBy,
        createdAt: document.createdAt
      }
    });
  } catch (error) {
    console.error('Error indexing document:', error);
  }
}

function hasPermission(user, document, action) {
  // Owner has all permissions
  if (document.uploadedBy.toString() === user.id) {
    return true;
  }
  
  // Check public access
  if (document.permissions.public && action === 'view') {
    return true;
  }
  
  // Check user permissions
  const userPermission = document.permissions.users.find(
    p => p.userId.toString() === user.id
  );
  
  if (userPermission) {
    const permissionLevels = {
      view: ['view', 'edit', 'admin'],
      download: ['view', 'edit', 'admin'],
      edit: ['edit', 'admin'],
      delete: ['admin']
    };
    
    return permissionLevels[action].includes(userPermission.permission);
  }
  
  return false;
}

async function logActivity(userId, action, documentId) {
  const ActivityLog = require('../models/ActivityLog');
  await ActivityLog.create({
    user: userId,
    action,
    document: documentId,
    timestamp: new Date()
  });
}

module.exports = router;