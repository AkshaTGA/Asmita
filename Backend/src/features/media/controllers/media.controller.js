const mediaService = require('../services/media.service');

class MediaController {
  async getAllMedia(req, res, next) {
    try {
      const { placement } = req.query;
      const assets = await mediaService.getAllMedia({ placement });
      res.json({
        success: true,
        count: assets.length,
        data: assets
      });
    } catch (err) {
      next(err);
    }
  }

  async getMediaById(req, res, next) {
    try {
      const asset = await mediaService.getMediaById(req.params.id);
      res.json({
        success: true,
        data: asset
      });
    } catch (err) {
      next(err);
    }
  }

  async registerUrl(req, res, next) {
    try {
      const asset = await mediaService.registerDirectUrl(
        req.body,
        req.user?.id,
        req.ip
      );
      res.status(201).json({
        success: true,
        message: 'Media asset registered successfully via public URL',
        data: asset
      });
    } catch (err) {
      next(err);
    }
  }

  async updateMedia(req, res, next) {
    try {
      const asset = await mediaService.updateMedia(
        req.params.id,
        req.body,
        req.user?.id,
        req.ip
      );
      res.json({
        success: true,
        message: 'Media asset updated successfully',
        data: asset
      });
    } catch (err) {
      next(err);
    }
  }

  async deleteMedia(req, res, next) {
    try {
      const asset = await mediaService.deleteMedia(
        req.params.id,
        req.user?.id,
        req.ip
      );
      res.json({
        success: true,
        message: 'Media asset removed successfully',
        data: asset
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new MediaController();
