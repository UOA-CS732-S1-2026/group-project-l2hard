import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';

describe('GET /api/test', () => {
  it('should return backend test message', async () => {
    const response = await request(app).get('/api/test');

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Hello from backend API');
  });
});
