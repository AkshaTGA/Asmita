const path = require('path');
const mediaRepository = require('../repositories/media.repository');
const contentRepository = require('../../content/repositories/content.repository');
const auditService = require('../../audit/services/audit.service');

function validatePublicImageUrl(url) {
  if (!url || typeof url !== 'string') {
    throw { statusCode: 400, message: 'Image URL is required' };
  }

  const trimmed = url.trim();

  // Allow local uploaded/preset images
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/images/')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);

    // Reject search engine result URLs
    if (parsed.hostname.includes('google.') && (parsed.pathname.includes('/imgres') || parsed.pathname.includes('/search'))) {
      throw { statusCode: 400, message: 'Google Images search result URLs are not direct images. Please provide a direct public image URL.' };
    }

    // Reject Google Drive preview/open links
    if (parsed.hostname.includes('drive.google.com') && (parsed.pathname.includes('/file/d/') || parsed.pathname.includes('/open'))) {
      throw { statusCode: 400, message: 'Private Google Drive preview URLs cannot be loaded directly. Use a direct public image URL or upload the file.' };
    }

    // Supported protocols
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw { statusCode: 400, message: 'Image URL must use http or https' };
    }

    return trimmed;
  } catch (err) {
    if (err.statusCode) throw err;
    throw { statusCode: 400, message: 'Invalid URL format' };
  }
}

class MediaService {
  async getAllMedia(filter) {
    return mediaRepository.getAll(filter);
  }

  async getMediaById(id) {
    const asset = await mediaRepository.getById(id);
    if (!asset) {
      throw { statusCode: 404, message: 'Media asset not found' };
    }
    return asset;
  }

  async registerDirectUrl(data, userId, ipAddress) {
    const validUrl = validatePublicImageUrl(data.url);
    const placement = data.placement || 'general';
    const alt_text = data.alt_text || data.filename || 'Asmita Media Asset';

    // Infer filename
    let filename = data.filename;
    if (!filename) {
      try {
        const u = new URL(validUrl);
        filename = path.basename(u.pathname) || 'remote-image.jpg';
      } catch (e) {
        filename = 'remote-image.jpg';
      }
    }

    // Infer MIME type
    let mime_type = 'image/jpeg';
    const ext = path.extname(filename).toLowerCase();
    if (ext === '.png') mime_type = 'image/png';
    else if (ext === '.webp') mime_type = 'image/webp';
    else if (ext === '.svg') mime_type = 'image/svg+xml';
    else if (ext === '.gif') mime_type = 'image/gif';

    const asset = await mediaRepository.create({
      filename,
      url: validUrl,
      placement,
      alt_text,
      file_size: data.file_size || 0,
      mime_type
    });

    // Synchronize branding placements with site_content
    await this.syncBrandingPlacement(placement, validUrl);

    await auditService.recordLog({
      userId,
      action: 'REGISTER_MEDIA_URL',
      entity: 'MEDIA',
      entityId: asset.id,
      details: { url: validUrl, placement },
      ipAddress
    });

    return asset;
  }

  async updateMedia(id, data, userId, ipAddress) {
    const existing = await this.getMediaById(id);
    if (data.url) {
      data.url = validatePublicImageUrl(data.url);
    }

    const updated = await mediaRepository.update(id, data);

    if (data.placement && (data.url || existing.url)) {
      await this.syncBrandingPlacement(data.placement, data.url || existing.url);
    }

    await auditService.recordLog({
      userId,
      action: 'UPDATE_MEDIA',
      entity: 'MEDIA',
      entityId: id,
      details: data,
      ipAddress
    });

    return updated;
  }

  async deleteMedia(id, userId, ipAddress) {
    const existing = await this.getMediaById(id);
    const deleted = await mediaRepository.delete(id);

    await auditService.recordLog({
      userId,
      action: 'DELETE_MEDIA',
      entity: 'MEDIA',
      entityId: id,
      details: { filename: existing.filename },
      ipAddress
    });

    return deleted;
  }

  async syncBrandingPlacement(placement, url) {
    const brandingKeys = {
      college_logo: 'college_logo',
      asmita_logo: 'asmita_logo',
      hero_banner: 'hero_banner',
      event_poster: 'event_poster'
    };

    const targetKey = brandingKeys[placement];
    if (targetKey) {
      try {
        await contentRepository.updateSiteText(
          targetKey,
          url,
          'branding',
          placement.replace('_', ' ').toUpperCase()
        );
      } catch (err) {
        console.warn('syncBrandingPlacement error:', err.message);
      }
    }
  }
}

module.exports = new MediaService();
