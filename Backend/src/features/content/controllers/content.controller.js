const contentService = require('../services/content.service');

class ContentController {
  // Site Text
  async getSiteText(req, res, next) {
    try {
      const data = await contentService.getSiteText();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async updateSiteText(req, res, next) {
    try {
      const { key, value, section, label } = req.body;
      const data = await contentService.updateSiteText(key, value, section, label);
      res.json({ success: true, message: 'Site text updated successfully', data });
    } catch (err) {
      next(err);
    }
  }

  // Speakers
  async getSpeakers(req, res, next) {
    try {
      const data = await contentService.getSpeakers();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createSpeaker(req, res, next) {
    try {
      const data = await contentService.createSpeaker(req.body);
      res.status(201).json({ success: true, message: 'Speaker added successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async updateSpeaker(req, res, next) {
    try {
      const data = await contentService.updateSpeaker(req.params.id, req.body);
      res.json({ success: true, message: 'Speaker updated successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async deleteSpeaker(req, res, next) {
    try {
      const data = await contentService.deleteSpeaker(req.params.id);
      res.json({ success: true, message: 'Speaker deleted successfully', data });
    } catch (err) {
      next(err);
    }
  }

  // Sponsors
  async getSponsors(req, res, next) {
    try {
      const data = await contentService.getSponsors();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createSponsor(req, res, next) {
    try {
      const data = await contentService.createSponsor(req.body);
      res.status(201).json({ success: true, message: 'Sponsor added successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async updateSponsor(req, res, next) {
    try {
      const data = await contentService.updateSponsor(req.params.id, req.body);
      res.json({ success: true, message: 'Sponsor updated successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async deleteSponsor(req, res, next) {
    try {
      const data = await contentService.deleteSponsor(req.params.id);
      res.json({ success: true, message: 'Sponsor deleted successfully', data });
    } catch (err) {
      next(err);
    }
  }

  // Schedule Slots
  async getScheduleSlots(req, res, next) {
    try {
      const data = await contentService.getScheduleSlots();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createScheduleSlot(req, res, next) {
    try {
      const data = await contentService.createScheduleSlot(req.body);
      res.status(201).json({ success: true, message: 'Schedule slot added successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async updateScheduleSlot(req, res, next) {
    try {
      const data = await contentService.updateScheduleSlot(req.params.id, req.body);
      res.json({ success: true, message: 'Schedule slot updated successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async deleteScheduleSlot(req, res, next) {
    try {
      const data = await contentService.deleteScheduleSlot(req.params.id);
      res.json({ success: true, message: 'Schedule slot deleted successfully', data });
    } catch (err) {
      next(err);
    }
  }

  // Team Members
  async getTeamMembers(req, res, next) {
    try {
      const data = await contentService.getTeamMembers();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createTeamMember(req, res, next) {
    try {
      const data = await contentService.createTeamMember(req.body);
      res.status(201).json({ success: true, message: 'Team member added successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async updateTeamMember(req, res, next) {
    try {
      const data = await contentService.updateTeamMember(req.params.id, req.body);
      res.json({ success: true, message: 'Team member updated successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async deleteTeamMember(req, res, next) {
    try {
      const data = await contentService.deleteTeamMember(req.params.id);
      res.json({ success: true, message: 'Team member deleted successfully', data });
    } catch (err) {
      next(err);
    }
  }

  // Registration Cards
  async getRegistrationCards(req, res, next) {
    try {
      const data = await contentService.getRegistrationCards();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createRegistrationCard(req, res, next) {
    try {
      const data = await contentService.createRegistrationCard(req.body);
      res.status(201).json({ success: true, message: 'Registration card added successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async updateRegistrationCard(req, res, next) {
    try {
      const data = await contentService.updateRegistrationCard(req.params.id, req.body);
      res.json({ success: true, message: 'Registration card updated successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async deleteRegistrationCard(req, res, next) {
    try {
      const data = await contentService.deleteRegistrationCard(req.params.id);
      res.json({ success: true, message: 'Registration card deleted successfully', data });
    } catch (err) {
      next(err);
    }
  }

  // Info Cards
  async getInfoCards(req, res, next) {
    try {
      const data = await contentService.getInfoCards();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createInfoCard(req, res, next) {
    try {
      const data = await contentService.createInfoCard(req.body);
      res.status(201).json({ success: true, message: 'Info card added successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async updateInfoCard(req, res, next) {
    try {
      const data = await contentService.updateInfoCard(req.params.id, req.body);
      res.json({ success: true, message: 'Info card updated successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async deleteInfoCard(req, res, next) {
    try {
      const data = await contentService.deleteInfoCard(req.params.id);
      res.json({ success: true, message: 'Info card deleted successfully', data });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new ContentController();
