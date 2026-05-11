import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../src/app.js';
import Conversation from '../../src/models/Conversation.model.js';
import Message from '../../src/models/Message.model.js';
import {
  clearMemoryDb,
  connectMemoryDb,
  disconnectMemoryDb,
} from './helpers/memoryDb.js';
import { createTestUser } from './helpers/fixtures.js';
import { authHeader, createTokenForUser } from './helpers/auth.js';

const createUserAndToken = async (overrides = {}) => {
  const user = await createTestUser(overrides);
  return { user, token: createTokenForUser(user) };
};

const createConversationWithMessages = async ({ userId, summary = 'Lunch chat', sessionKey = 'session-1' }) => {
  const conversation = await Conversation.create({ userId, summary, sessionKey });
  await Message.create([
    {
      conversationId: conversation._id,
      senderType: 'user',
      text: 'I want rice under 15',
      role: 'user',
      content: 'I want rice under 15',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    },
    {
      conversationId: conversation._id,
      senderType: 'assistant',
      text: 'Try the chicken rice bowl.',
      role: 'assistant',
      content: 'Try the chicken rice bowl.',
      createdAt: new Date('2026-01-01T00:01:00.000Z'),
      updatedAt: new Date('2026-01-01T00:01:00.000Z'),
    },
  ]);

  return conversation;
};

describe('Conversations API', () => {
  beforeAll(async () => {
    await connectMemoryDb();
  });

  beforeEach(async () => {
    await clearMemoryDb();
  });

  afterAll(async () => {
    await disconnectMemoryDb();
  });

  it('should return 401 without token', async () => {
    const response = await request(app).get('/api/conversations');

    expect(response.status).toBe(401);
    expect(response.body.msg).toBe('Missing or invalid authorization header');
  });

  it('should list only current user conversations with last message', async () => {
    const { user, token } = await createUserAndToken({
      username: 'chatuser',
      email: 'chatuser@example.com',
    });
    const other = await createTestUser({
      username: 'otherchatuser',
      email: 'otherchat@example.com',
    });
    await createConversationWithMessages({ userId: user._id, summary: 'My lunch chat' });
    await createConversationWithMessages({ userId: other._id, summary: 'Other lunch chat' });

    const response = await request(app)
      .get('/api/conversations')
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].title).toBe('My lunch chat');
    expect(response.body.data[0].lastMessage).toBe('Try the chicken rice bowl.');
  });

  it('should return messages for an owned conversation', async () => {
    const { user, token } = await createUserAndToken();
    const conversation = await createConversationWithMessages({ userId: user._id });

    const response = await request(app)
      .get(`/api/conversations/${conversation._id}/messages`)
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data.conversation.summary).toBe('Lunch chat');
    expect(response.body.data.messages).toHaveLength(2);
    expect(response.body.data.messages.map((message) => message.senderType)).toEqual(['user', 'assistant']);
  });

  it('should return 404 for another user conversation', async () => {
    const { token } = await createUserAndToken({
      username: 'ownerone',
      email: 'ownerone@example.com',
    });
    const other = await createTestUser({
      username: 'ownertwo',
      email: 'ownertwo@example.com',
    });
    const conversation = await createConversationWithMessages({ userId: other._id });

    const response = await request(app)
      .get(`/api/conversations/${conversation._id}/messages`)
      .set(authHeader(token));

    expect(response.status).toBe(404);
    expect(response.body.msg).toBe('Conversation not found');
  });

  it('should delete an owned conversation and its messages', async () => {
    const { user, token } = await createUserAndToken();
    const conversation = await createConversationWithMessages({ userId: user._id });

    const response = await request(app)
      .delete(`/api/conversations/${conversation._id}`)
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.msg).toBe('Conversation deleted successfully');
    expect(await Conversation.countDocuments({ _id: conversation._id })).toBe(0);
    expect(await Message.countDocuments({ conversationId: conversation._id })).toBe(0);
  });

  it('should return 404 when deleting a missing conversation', async () => {
    const { token } = await createUserAndToken();
    const missingConversationId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .delete(`/api/conversations/${missingConversationId}`)
      .set(authHeader(token));

    expect(response.status).toBe(404);
    expect(response.body.msg).toBe('Conversation not found');
  });
});
