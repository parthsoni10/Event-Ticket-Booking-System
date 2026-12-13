const asyncHandler = require('../../utils/asyncHandler');
const { toPaginatedResponse, toEventResponse } = require('./events.mapper');

/**
 * Events controller
 * @param {EventsService} eventsService - Events service
 */
class EventsController {
  constructor(eventsService) {
    this.eventsService = eventsService;
  }

  /**
   * Create event (admin only)
   */
  createEvent = asyncHandler(async (req, res) => {
    const event = await this.eventsService.createEvent(req.body);
    res.status(201).json(toEventResponse(event));
  });

  /**
   * Get upcoming events (or all events when includePast=true)
   */
  getUpcomingEvents = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, includePast = false } = req.query;
    const parsedPage = parseInt(page, 10) || 1;
    const parsedLimit = parseInt(limit, 10) || 10;
    const allowPast = (includePast === true || includePast === 'true') && req.user?.role === 'ADMIN';
    const result = await this.eventsService.getUpcomingEvents({
      page: parsedPage,
      limit: parsedLimit,
      includePast: allowPast
    });
    res.json(toPaginatedResponse(result, parsedPage, parsedLimit));
  });

  /**
   * Search events
   */
  searchEvents = asyncHandler(async (req, res) => {
    const query = { ...req.query };
    const cleanNumeric = (val, parser) => (val !== undefined && val !== '' ? parser(val) : undefined);

    query.minPrice = cleanNumeric(query.minPrice, parseFloat);
    query.maxPrice = cleanNumeric(query.maxPrice, parseFloat);
    query.page = cleanNumeric(query.page, (v) => parseInt(v, 10)) || 1;
    query.limit = cleanNumeric(query.limit, (v) => parseInt(v, 10)) || 10;

    if (!query.q) delete query.q;
    if (!query.venue) delete query.venue;
    if (!query.category) delete query.category;
    if (!query.dateFrom) delete query.dateFrom;
    if (!query.dateTo) delete query.dateTo;

    const result = await this.eventsService.searchEvents(query);
    res.json(toPaginatedResponse(result, query.page, query.limit));
  });

  /**
   * Get event by ID
   */
  getEventById = asyncHandler(async (req, res) => {
    const event = await this.eventsService.getEventById(req.params.id);
    res.json(toEventResponse(event));
  });

  /**
   * Update event (admin only)
   */
  updateEvent = asyncHandler(async (req, res) => {
    const event = await this.eventsService.updateEvent(req.params.id, req.body);
    res.json(toEventResponse(event));
  });

  /**
   * Delete event (admin only)
   */
  deleteEvent = asyncHandler(async (req, res) => {
    await this.eventsService.deleteEvent(req.params.id);
    res.status(204).send();
  });

  /**
   * Add seats to event (admin only)
   */
  addSeats = asyncHandler(async (req, res) => {
    const event = await this.eventsService.addSeats(req.params.id, req.body.seats);
    res.json(toEventResponse(event));
  });

  /**
   * Book tickets for event
   */
  bookTickets = asyncHandler(async (req, res) => {
    const event = await this.eventsService.bookTickets(req.params.id, req.body.tickets);
    res.json(toEventResponse(event));
  });
}

module.exports = EventsController;