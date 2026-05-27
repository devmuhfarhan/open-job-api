const DocumentsService = require('../../services/postgres/DocumentsService');
const InvariantError = require('../../exceptions/InvariantError');
const fs = require('fs');
const path = require('path');

class DocumentsHandler {
  constructor() {
    this.service = new DocumentsService();
  }

  async postDocumentHandler(req, res, next) {
    try {
      if (!req.file) {
        throw new InvariantError('File document harus disertakan / File is required');
      }

      if (req.file.mimetype !== 'application/pdf') {
        throw new InvariantError('File document harus disertakan / File is required, only PDF is allowed');
      }

      const { id: userId } = req.user;
      const { filename, path: filePath, originalname, size } = req.file;

      const documentId = await this.service.addDocument({
        user_id: userId,
        filename,
        path: filePath,
        originalname,
        size
      });

      res.status(201).json({
        status: 'success',
        data: {
          documentId,
          filename,
          originalName: originalname,
          size
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getDocumentsHandler(req, res, next) {
    try {
      const documents = await this.service.getDocuments();

      res.status(200).json({
        status: 'success',
        data: {
          documents,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getDocumentByIdHandler(req, res, next) {
    try {
      const { id } = req.params;
      const document = await this.service.getDocumentById(id);

      const fullPath = path.resolve(document.path);
      if (fs.existsSync(fullPath)) {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${document.originalname}"`);
        const fileStream = fs.createReadStream(fullPath);
        return fileStream.pipe(res);
      }

      // If file doesn't exist on disk, we just send 404
      res.status(404).json({
        status: 'failed',
        message: 'File not found on server'
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteDocumentHandler(req, res, next) {
    try {
      const { id } = req.params;
      const document = await this.service.getDocumentById(id);
      
      await this.service.deleteDocument(id);
      
      const fullPath = path.resolve(document.path);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }

      res.status(200).json({
        status: 'success',
        message: 'Document berhasil dihapus',
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = DocumentsHandler;
