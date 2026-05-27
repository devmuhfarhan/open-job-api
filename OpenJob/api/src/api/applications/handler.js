const ApplicationsService = require('../../services/postgres/ApplicationsService');
const ApplicationsValidator = require('../../validator/applications');
const CacheService = require('../../services/CacheService');
const ProducerService = require('../../services/rabbitmq/ProducerService');

class ApplicationsHandler {
  constructor() {
    this.service = new ApplicationsService();
  }

  async postApplicationHandler(req, res, next) {
    try {
      ApplicationsValidator.validatePostApplicationPayload(req.body);
      const applicationId = await this.service.addApplication(req.body);

      // Publish to RabbitMQ
      const message = {
        event: 'application.created',
        data: {
          id: applicationId,
          user_id: req.body.user_id,
          job_id: req.body.job_id,
          status: req.body.status || 'pending',
        },
      };
      await ProducerService.sendMessage('application:notification', JSON.stringify(message));

      // Invalidate cache
      await CacheService.deleteByPrefix('applications:');

      res.status(201).json({
        status: 'success',
        data: {
          id: applicationId,
          user_id: req.body.user_id,
          job_id: req.body.job_id,
          status: req.body.status || 'pending',
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getApplicationsHandler(req, res, next) {
    try {
      const cacheKey = 'applications:all';
      if (await CacheService.has(cacheKey)) {
        res.setHeader('X-Data-Source', 'cache');
        const cached = await CacheService.get(cacheKey);
        return res.status(200).json({
          status: 'success',
          data: { applications: cached },
        });
      }

      const applications = await this.service.getApplications();
      await CacheService.set(cacheKey, applications);
      res.setHeader('X-Data-Source', 'database');

      res.status(200).json({
        status: 'success',
        data: { applications },
      });
    } catch (error) {
      next(error);
    }
  }

  async getApplicationByIdHandler(req, res, next) {
    try {
      const { id } = req.params;
      const cacheKey = `applications:id:${id}`;

      if (await CacheService.has(cacheKey)) {
        res.setHeader('X-Data-Source', 'cache');
        const cached = await CacheService.get(cacheKey);
        return res.status(200).json({
          status: 'success',
          data: cached,
        });
      }

      const application = await this.service.getApplicationById(id);
      await CacheService.set(cacheKey, application);
      res.setHeader('X-Data-Source', 'database');

      res.status(200).json({
        status: 'success',
        data: application,
      });
    } catch (error) {
      next(error);
    }
  }

  async getApplicationsByUserIdHandler(req, res, next) {
    try {
      const { userId } = req.params;
      const cacheKey = `applications:userId:${userId}`;

      if (await CacheService.has(cacheKey)) {
        res.setHeader('X-Data-Source', 'cache');
        const cached = await CacheService.get(cacheKey);
        return res.status(200).json({
          status: 'success',
          data: { applications: cached },
        });
      }

      const applications = await this.service.getApplicationsByUserId(userId);
      await CacheService.set(cacheKey, applications);
      res.setHeader('X-Data-Source', 'database');

      res.status(200).json({
        status: 'success',
        data: { applications },
      });
    } catch (error) {
      next(error);
    }
  }

  async getApplicationsByJobIdHandler(req, res, next) {
    try {
      const { jobId } = req.params;
      const cacheKey = `applications:jobId:${jobId}`;

      if (await CacheService.has(cacheKey)) {
        res.setHeader('X-Data-Source', 'cache');
        const cached = await CacheService.get(cacheKey);
        return res.status(200).json({
          status: 'success',
          data: { applications: cached },
        });
      }

      const applications = await this.service.getApplicationsByJobId(jobId);
      await CacheService.set(cacheKey, applications);
      res.setHeader('X-Data-Source', 'database');

      res.status(200).json({
        status: 'success',
        data: { applications },
      });
    } catch (error) {
      next(error);
    }
  }

  async putApplicationHandler(req, res, next) {
    try {
      ApplicationsValidator.validatePutApplicationPayload(req.body);
      const { id } = req.params;
      const { status } = req.body;

      await this.service.updateApplicationStatus(id, status);
      await CacheService.deleteByPrefix('applications:');

      res.status(200).json({
        status: 'success',
        message: 'Application berhasil diperbarui',
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteApplicationHandler(req, res, next) {
    try {
      const { id } = req.params;
      await this.service.deleteApplication(id);
      await CacheService.deleteByPrefix('applications:');

      res.status(200).json({
        status: 'success',
        message: 'Application berhasil dihapus',
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ApplicationsHandler;
