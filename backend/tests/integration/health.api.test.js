const request = require('supertest');
const { createApp } = require('../../src/app');

describe('Health Check', () => {
  let app;

  beforeAll(() => {
    app = createApp();
  });

  test('GET /api/health returns 200 with status ok', async () => {
    const response = await request(app)
      .get('/api/health')
      .expect(200);

    expect(response.body).toEqual({ status: 'ok' });
  });
});

describe('404 Handler', () => {
  let app;

  beforeAll(() => {
    app = createApp();
  });

  test('GET /unknown returns 404 with uniform error shape', async () => {
    const response = await request(app)
      .get('/unknown')
      .expect(404);

    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toHaveProperty('code', 'NOT_FOUND');
    expect(response.body.error).toHaveProperty('message');
  });

  test('POST /api/unknown returns 404 with uniform error shape', async () => {
    const response = await request(app)
      .post('/api/unknown')
      .send({})
      .expect(404);

    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toHaveProperty('code', 'NOT_FOUND');
    expect(response.body.error).toHaveProperty('message');
  });
});