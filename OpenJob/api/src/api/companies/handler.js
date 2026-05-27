const CompaniesService = require('../../services/postgres/CompaniesService');
const CompaniesValidator = require('../../validator/companies');
const CacheService = require('../../services/CacheService');

class CompaniesHandler {
  constructor() {
    this.service = new CompaniesService();
  }

  async postCompanyHandler(req, res, next) {
    try {
      CompaniesValidator.validateCompanyPayload(req.body);
      const companyId = await this.service.addCompany(req.body);

      await CacheService.deleteByPrefix('companies:');

      res.status(201).json({
        status: 'success',
        data: {
          id: companyId,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getCompaniesHandler(req, res, next) {
    try {
      const cacheKey = 'companies:all';
      if (await CacheService.has(cacheKey)) {
        res.setHeader('X-Data-Source', 'cache');
        const cached = await CacheService.get(cacheKey);
        return res.status(200).json({
          status: 'success',
          data: {
            companies: cached,
          },
        });
      }

      const companies = await this.service.getCompanies();
      await CacheService.set(cacheKey, companies);
      res.setHeader('X-Data-Source', 'database');

      res.status(200).json({
        status: 'success',
        data: {
          companies,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getCompanyByIdHandler(req, res, next) {
    try {
      const { id } = req.params;
      const cacheKey = `companies:id:${id}`;

      if (await CacheService.has(cacheKey)) {
        res.setHeader('X-Data-Source', 'cache');
        const cached = await CacheService.get(cacheKey);
        return res.status(200).json({
          status: 'success',
          data: cached,
        });
      }

      const company = await this.service.getCompanyById(id);
      await CacheService.set(cacheKey, company);
      res.setHeader('X-Data-Source', 'database');

      res.status(200).json({
        status: 'success',
        data: company,
      });
    } catch (error) {
      next(error);
    }
  }

  async putCompanyHandler(req, res, next) {
    try {
      CompaniesValidator.validateCompanyPayload(req.body);
      const { id } = req.params;

      await this.service.updateCompany(id, req.body);
      await CacheService.deleteByPrefix('companies:');

      res.status(200).json({
        status: 'success',
        message: 'Company berhasil diperbarui',
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteCompanyHandler(req, res, next) {
    try {
      const { id } = req.params;
      await this.service.deleteCompany(id);
      await CacheService.deleteByPrefix('companies:');

      res.status(200).json({
        status: 'success',
        message: 'Company berhasil dihapus',
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = CompaniesHandler;
