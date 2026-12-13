const { ZodError, z } = require('zod');
const { Prisma } = require('@prisma/client');
const errorHandler = require('../../src/middleware/errorHandler');
const authenticate = require('../../src/middleware/authenticate');
const authorizeAdmin = require('../../src/middleware/authorizeAdmin');
const validate = require('../../src/middleware/validate');
const {
  AppError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  UnprocessableEntityError,
  InternalServerError
} = require('../../src/errors/AppError');
const { now, setClock, resetClock } = require('../../src/utils/clock');
const { generateToken, verifyToken } = require('../../src/utils/jwt');
const { toCents, fromCents, formatCents } = require('../../src/utils/money');
const { buildPagination, parsePagination, getOffset } = require('../../src/utils/pagination');

const createMockRes = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

describe('Error classes, Middleware, and Utilities', () => {
  describe('AppError subclasses', () => {
    test('constructs all error types with expected codes and statusCodes', () => {
      expect(new BadRequestError('bad', [{ field: 'x' }]).statusCode).toBe(400);
      expect(new UnauthorizedError().statusCode).toBe(401);
      expect(new ForbiddenError().statusCode).toBe(403);
      expect(new NotFoundError().statusCode).toBe(404);
      expect(new ConflictError('dup').statusCode).toBe(409);
      expect(new UnprocessableEntityError('unproc').statusCode).toBe(422);
      expect(new InternalServerError().statusCode).toBe(500);
      expect(new AppError('custom', 418, 'TEAPOT').code).toBe('TEAPOT');
    });
  });

  describe('errorHandler middleware', () => {
    test('handles malformed JSON SyntaxError', () => {
      const err = new SyntaxError('Unexpected token');
      err.status = 400;
      err.body = '{';
      const res = createMockRes();
      errorHandler(err, {}, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        error: { code: 'BAD_REQUEST', message: 'Invalid JSON format' }
      });
    });

    test('handles payload too large error', () => {
      const res = createMockRes();
      errorHandler({ type: 'entity.too.large' }, {}, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(413);
    });

    test('handles direct ZodError', () => {
      const res = createMockRes();
      let zodErr;
      try {
        z.object({ email: z.string().email() }).parse({ email: 'bad' });
      } catch (e) {
        zodErr = e;
      }
      expect(zodErr).toBeInstanceOf(ZodError);
      errorHandler(zodErr, {}, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({ code: 'BAD_REQUEST', message: 'Validation failed' })
        })
      );
    });

    test('handles Prisma known request errors (P2002, P2003, P2004) and validation error', () => {
      const p2002 = new Prisma.PrismaClientKnownRequestError('dup', {
        code: 'P2002',
        clientVersion: '5.0.0',
        meta: { target: ['email'] }
      });
      const res1 = createMockRes();
      errorHandler(p2002, {}, res1, jest.fn());
      expect(res1.status).toHaveBeenCalledWith(409);

      const p2003 = new Prisma.PrismaClientKnownRequestError('fk', {
        code: 'P2003',
        clientVersion: '5.0.0',
        meta: { field_name: 'eventId' }
      });
      const res2 = createMockRes();
      errorHandler(p2003, {}, res2, jest.fn());
      expect(res2.status).toHaveBeenCalledWith(400);

      const p2004 = new Prisma.PrismaClientKnownRequestError('check', {
        code: 'P2004',
        clientVersion: '5.0.0',
        meta: { constraint: 'Event_seatsAvailable_check' }
      });
      const res3 = createMockRes();
      errorHandler(p2004, {}, res3, jest.fn());
      expect(res3.status).toHaveBeenCalledWith(400);

      const pVal = new Prisma.PrismaClientValidationError('bad data', { clientVersion: '5.0.0' });
      const res4 = createMockRes();
      errorHandler(pVal, {}, res4, jest.fn());
      expect(res4.status).toHaveBeenCalledWith(400);
    });

    test('handles AppError with array details, object details, and empty details', () => {
      const res1 = createMockRes();
      errorHandler(new BadRequestError('bad', [{ field: 'a', message: 'req' }]), {}, res1, jest.fn());
      expect(res1.status).toHaveBeenCalledWith(400);

      const res2 = createMockRes();
      errorHandler(new ConflictError('dup', { field: 'code' }), {}, res2, jest.fn());
      expect(res2.status).toHaveBeenCalledWith(409);

      const res3 = createMockRes();
      errorHandler(new NotFoundError('missing'), {}, res3, jest.fn());
      expect(res3.status).toHaveBeenCalledWith(404);
    });

    test('handles JWT errors and unexpected 500 errors', () => {
      const res1 = createMockRes();
      errorHandler({ name: 'JsonWebTokenError', message: 'jwt malformed' }, {}, res1, jest.fn());
      expect(res1.status).toHaveBeenCalledWith(401);

      const res2 = createMockRes();
      errorHandler({ name: 'TokenExpiredError', message: 'expired' }, {}, res2, jest.fn());
      expect(res2.status).toHaveBeenCalledWith(401);

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const res3 = createMockRes();
      errorHandler(new Error('boom'), {}, res3, jest.fn());
      expect(res3.status).toHaveBeenCalledWith(500);
      consoleSpy.mockRestore();
    });
  });

  describe('authenticate middleware', () => {
    test('rejects missing or malformed Authorization header', () => {
      const next1 = jest.fn();
      authenticate({ headers: {} }, {}, next1);
      expect(next1.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);

      const next2 = jest.fn();
      authenticate({ headers: { authorization: 'Basic abc' } }, {}, next2);
      expect(next2.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
    });

    test('attaches user on valid token and rejects invalid/expired tokens', () => {
      const token = generateToken({ id: 'u1', email: 'u@example.com', role: 'USER' });
      const req = { headers: { authorization: `Bearer ${token}` } };
      const nextOk = jest.fn();
      authenticate(req, {}, nextOk);
      expect(nextOk).toHaveBeenCalledWith();
      expect(req.user).toEqual({ id: 'u1', email: 'u@example.com', role: 'USER' });

      const nextBad = jest.fn();
      authenticate({ headers: { authorization: 'Bearer invalid.jwt.token' } }, {}, nextBad);
      expect(nextBad.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
      expect(nextBad.mock.calls[0][0].message).toBe('Invalid token');
    });
  });

  describe('authorizeAdmin middleware', () => {
    test('rejects missing req.user and non-admin user, allows ADMIN', () => {
      const next1 = jest.fn();
      authorizeAdmin({}, {}, next1);
      expect(next1.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);

      const next2 = jest.fn();
      authorizeAdmin({ user: { role: 'USER' } }, {}, next2);
      expect(next2.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);

      const next3 = jest.fn();
      authorizeAdmin({ user: { role: 'ADMIN' } }, {}, next3);
      expect(next3).toHaveBeenCalledWith();
    });
  });

  describe('validate middleware', () => {
    test('parses valid input and forwards non-Zod errors', () => {
      const schema = z.object({ page: z.coerce.number().int().min(1) });
      const req = { query: { page: '2' } };
      const nextOk = jest.fn();
      validate(schema, 'query')(req, {}, nextOk);
      expect(req.query).toEqual({ page: 2 });
      expect(nextOk).toHaveBeenCalledWith();

      const throwingSchema = {
        parse: () => {
          throw new Error('non-zod');
        }
      };
      const nextErr = jest.fn();
      validate(throwingSchema, 'body')({ body: {} }, {}, nextErr);
      expect(nextErr.mock.calls[0][0]).toBeInstanceOf(Error);
    });
  });

  describe('utils (clock, jwt, money, pagination)', () => {
    afterEach(() => {
      resetClock();
    });

    test('clock supports setClock with Date or string and resetClock', () => {
      const fixed = new Date('2027-01-01T00:00:00Z');
      setClock(fixed);
      expect(now()).toEqual(fixed);
      setClock('2027-02-01T00:00:00Z');
      expect(now()).toEqual(new Date('2027-02-01T00:00:00Z'));
      resetClock();
      expect(now()).toBeInstanceOf(Date);
    });

    test('jwt verifyToken decodes generated token', () => {
      const token = generateToken({ id: 'u2', email: 'a@b.com', role: 'ADMIN' });
      const decoded = verifyToken(token);
      expect(decoded.id).toBe('u2');
      expect(decoded.role).toBe('ADMIN');
    });

    test('money formats cents accurately', () => {
      expect(toCents(19.99)).toBe(1999);
      expect(fromCents(1999)).toBe(19.99);
      expect(formatCents(1999)).toBe('$19.99');
    });

    test('pagination helpers compute metadata, defaults, and offsets', () => {
      expect(buildPagination(2, 10, 25)).toEqual({
        page: 2,
        limit: 10,
        total: 25,
        totalPages: 3,
        hasNext: true,
        hasPrev: true
      });
      expect(parsePagination({})).toEqual({ page: 1, limit: 10 });
      expect(parsePagination({ page: '0', limit: '500' })).toEqual({ page: 1, limit: 100 });
      expect(getOffset(3, 10)).toBe(20);
    });
  });
});
