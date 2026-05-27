const BookmarksService = require('../../services/postgres/BookmarksService');
const CacheService = require('../../services/CacheService');

class BookmarksHandler {
  constructor() {
    this.service = new BookmarksService();
  }

  async getBookmarksHandler(req, res, next) {
    try {
      const { id: userId } = req.user;
      const cacheKey = `bookmarks:userId:${userId}`;

      if (await CacheService.has(cacheKey)) {
        res.setHeader('X-Data-Source', 'cache');
        const cached = await CacheService.get(cacheKey);
        return res.status(200).json({
          status: 'success',
          data: {
            bookmarks: JSON.parse(cached),
          },
        });
      }

      const bookmarks = await this.service.getBookmarks(userId);
      await CacheService.set(cacheKey, JSON.stringify(bookmarks));
      res.setHeader('X-Data-Source', 'database');

      res.status(200).json({
        status: 'success',
        data: {
          bookmarks,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = BookmarksHandler;
