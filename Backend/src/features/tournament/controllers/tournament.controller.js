const tournamentService = require('../services/tournament.service');

// Thin adapter: run the service call, wrap the result as { success, data }.
const handle = (fn, status = 200) => async (req, res, next) => {
  try {
    const data = await fn(req);
    res.status(status).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const who = (req) => [req.user && req.user.id, req.ip];

module.exports = {
  listStages: handle((req) => tournamentService.listStages(req.query.sportId)),
  createStage: handle((req) => tournamentService.createStage(req.body, ...who(req)), 201),
  updateStage: handle((req) => tournamentService.updateStage(parseInt(req.params.id, 10), req.body, ...who(req))),
  deleteStage: handle((req) => tournamentService.deleteStage(parseInt(req.params.id, 10), ...who(req))),
  reorderStages: handle((req) => tournamentService.reorderStages(req.params.sportId, req.body.ids, ...who(req))),
  generateStage: handle((req) => tournamentService.generateStage(parseInt(req.params.id, 10), req.body, ...who(req)), 201),
  generateRoundRobin: handle((req) => tournamentService.generateRoundRobin(parseInt(req.params.id, 10), req.body, ...who(req)), 201),
  overview: handle((req) => tournamentService.overview(req.query.sportId)),
  setMatchSlots: handle((req) => tournamentService.setMatchSlots(parseInt(req.params.id, 10), req.body, ...who(req))),
  setMatchEntries: handle((req) => tournamentService.setMatchEntries(parseInt(req.params.id, 10), req.body, ...who(req))),
  completeMatch: handle((req) => tournamentService.completeMatch(parseInt(req.params.id, 10), req.body, ...who(req))),
  reopenMatch: handle((req) => tournamentService.reopenMatch(parseInt(req.params.id, 10), req.body, ...who(req))),
  deleteMatch: handle((req) => tournamentService.deleteMatch(parseInt(req.params.id, 10), ...who(req))),
  setTeamTotals: handle((req) => tournamentService.setTeamTotals(parseInt(req.params.id, 10), req.body, ...who(req))),
  recalculateStandings: handle((req) => tournamentService.recalculateStandings(...who(req))),
  resetStandings: handle((req) => tournamentService.resetStandings(req.body, ...who(req))),
  getRankOverrides: handle(() => tournamentService.getRankOverrides()),
  setRankOverrides: handle((req) => tournamentService.setRankOverrides(req.body.items, ...who(req)))
};
