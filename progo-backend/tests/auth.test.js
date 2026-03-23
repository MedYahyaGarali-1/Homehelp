const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const User = require('../src/models/User');
const WorkerProfile = require('../src/models/WorkerProfile');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.JWT_SECRET = 'test-secret';
  process.env.JWT_EXPIRES_IN = '7d';
  process.env.PLATFORM_COMMISSION_RATE = '0.20';
  process.env.NODE_ENV = 'test';
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    it('should register a new customer', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@test.com',
          phone: '+21612345678',
          password: 'password123',
          firstName: 'Test',
          lastName: 'User',
          role: 'customer',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.email).toBe('test@test.com');
      expect(res.body.data.user.role).toBe('customer');
    });

    it('should register a new worker and create worker profile', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'worker@test.com',
          phone: '+21698765432',
          password: 'password123',
          firstName: 'Worker',
          lastName: 'Test',
          role: 'worker',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('worker');

      // Check worker profile was created
      const profile = await WorkerProfile.findOne({ user: res.body.data.user.id });
      expect(profile).toBeTruthy();
    });

    it('should not register with duplicate email', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          email: 'dup@test.com',
          phone: '+21611111111',
          password: 'password123',
          firstName: 'First',
          lastName: 'User',
          role: 'customer',
        });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'dup@test.com',
          phone: '+21622222222',
          password: 'password123',
          firstName: 'Second',
          lastName: 'User',
          role: 'customer',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should validate required fields', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'invalid-email',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          email: 'login@test.com',
          phone: '+21655555555',
          password: 'password123',
          firstName: 'Login',
          lastName: 'Test',
          role: 'customer',
        });
    });

    it('should login with valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'login@test.com',
          password: 'password123',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.email).toBe('login@test.com');
    });

    it('should reject invalid password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'login@test.com',
          password: 'wrongpassword',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject non-existent email', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'noone@test.com',
          password: 'password123',
        });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return current user profile', async () => {
      const registerRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'me@test.com',
          phone: '+21666666666',
          password: 'password123',
          firstName: 'Me',
          lastName: 'Test',
          role: 'customer',
        });

      const token = registerRes.body.data.token;

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe('me@test.com');
    });

    it('should reject request without token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('should reject invalid token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token');

      expect(res.status).toBe(401);
    });
  });
});
