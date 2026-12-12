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
   * Get upcoming events
   */
  getUpcomingEvents = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10 } = req.query;
    const result = await this.eventsService.getUpcomingEvents({ page: parseInt(page), limit: parseInt(limit) });
    res.json(toPaginatedResponse(result, parseInt(page), parseInt(limit)));
  });

  /**
   * Search events
   */
  searchEvents = asyncHandler(async (req, res) => {
    const query = { ...req.query };
    // Convert numeric query params
    if (query.minPrice) query.minPrice = parseFloat(query.minPrice);
    if (query.maxPrice) query.maxPrice = parseFloat(query.maxPrice);
    if (query.page) query.page = parseInt(query.page);
    if (query.limit) query.limit = parseInt(query.limit);
    
    const result = await this.eventsService.searchEvents(query);
    res.json(toPaginatedResponse(result, query.page || 1, query.limit || 10));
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