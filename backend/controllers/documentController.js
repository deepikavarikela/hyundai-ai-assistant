const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const Document = require('../models/Document');
const aiService = require('../services/aiService');

const KNOWN_MODELS = [
  'Alcazar',
  'Creta',
  'i20',
  'Aura',
  'Verna',
  'Venue',
  'Exter',
  'Tucson',
  'Ioniq 5',
  'Kona',
  'Grand i10 Nios',
];

function inferVehicleModel(fileName, providedModel) {
  if (providedModel && providedModel.trim()) {
    return providedModel.trim();
  }
  const lower = fileName.toLowerCase();
  for (const model of KNOWN_MODELS) {
    if (lower.includes(model.toLowerCase())) {
      return model;
    }
  }
  return 'Hyundai General';
}

function computeFileHash(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

function safeUnlink(filePath) {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (_) {
      // Ignore cleanup errors
    }
  }
}

exports.uploadDocument = async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Please attach a PDF brochure file.' });
  }

  const ownerId = req.user._id.toString();
  const absolutePath = path.resolve(req.file.path);

  try {
    const fileHash = await computeFileHash(absolutePath);
    const duplicate = await Document.findOne({
      ownerId: req.user._id,
      fileHash,
      processingStatus: 'completed',
    });

    if (duplicate) {
      safeUnlink(absolutePath);
      return res.status(409).json({
        message: `Duplicate brochure detected: "${duplicate.fileName}" is already uploaded and indexed.`,
        existingDocument: duplicate,
      });
    }

    const vehicleModel = inferVehicleModel(req.file.originalname, req.body.vehicleModel);

    const doc = await Document.create({
      fileName: req.file.originalname,
      vehicleModel,
      filePath: absolutePath,
      fileHash,
      fileSize: req.file.size,
      processingStatus: 'processing',
      ownerId: req.user._id,
    });

    try {
      const result = await aiService.ingestDocument({
        document_id: doc._id.toString(),
        owner_id: ownerId,
        file_name: doc.fileName,
        vehicle_model: doc.vehicleModel,
        file_path: doc.filePath,
      });

      doc.processingStatus = 'completed';
      doc.totalChunks = result.totalChunks || 0;
      doc.totalPages = result.totalPages || 0;
      doc.processingError = null;
      await doc.save();

      return res.status(201).json({
        message: 'Brochure uploaded and indexed successfully.',
        document: doc,
      });
    } catch (aiErr) {
      doc.processingStatus = 'failed';
      doc.processingError = aiErr.message || 'Failed to index PDF brochure.';
      await doc.save();

      return res.status(aiErr.statusCode || 500).json({
        message: doc.processingError,
        document: doc,
      });
    }
  } catch (err) {
    safeUnlink(absolutePath);
    next(err);
  }
};

exports.listDocuments = async (req, res, next) => {
  try {
    const documents = await Document.find({ ownerId: req.user._id }).sort({ uploadDate: -1 });
    res.json({ documents });
  } catch (err) {
    next(err);
  }
};

exports.getDocument = async (req, res, next) => {
  try {
    const doc = await Document.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!doc) {
      return res.status(404).json({ message: 'Document not found.' });
    }
    res.json({ document: doc });
  } catch (err) {
    next(err);
  }
};

exports.deleteDocument = async (req, res, next) => {
  try {
    const doc = await Document.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!doc) {
      return res.status(404).json({ message: 'Document not found.' });
    }

    try {
      await aiService.deleteDocumentVectors(doc._id.toString());
    } catch (aiErr) {
      // If document failed before indexing or vectors don't exist, still allow deletion
      console.warn(`Vector deletion warning for ${doc._id}:`, aiErr.message);
    }

    safeUnlink(doc.filePath);
    await doc.deleteOne();

    res.json({ message: 'Document deleted successfully.', id: req.params.id });
  } catch (err) {
    next(err);
  }
};
