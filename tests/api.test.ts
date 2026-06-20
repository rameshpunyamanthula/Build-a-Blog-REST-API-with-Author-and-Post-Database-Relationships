import request from 'supertest';
import { app } from '../src/index';
import { prisma } from '../src/utils/db';

beforeAll(async () => {
  // Ensure connection is established
  await prisma.$connect();
});

afterAll(async () => {
  // Disconnect from database to prevent hanging connections
  await prisma.$disconnect();
});

beforeEach(async () => {
  // Clean tables to ensure tests run in isolation
  await prisma.post.deleteMany({});
  await prisma.author.deleteMany({});
});

describe('RESTful Blog API Integration Tests', () => {
  
  // --- Author Entity Tests ---
  describe('Author Endpoints', () => {
    
    test('POST /authors - should create a new author successfully', async () => {
      const response = await request(app)
        .post('/authors')
        .send({
          name: 'Jane Doe',
          email: 'jane.doe@example.com'
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe('Jane Doe');
      expect(response.body.email).toBe('jane.doe@example.com');
    });

    test('POST /authors - should reject missing name or email with 400', async () => {
      const res1 = await request(app)
        .post('/authors')
        .send({ email: 'no.name@example.com' });
      expect(res1.status).toBe(400);

      const res2 = await request(app)
        .post('/authors')
        .send({ name: 'No Email' });
      expect(res2.status).toBe(400);
    });

    test('POST /authors - should reject duplicate email with 400 or 409', async () => {
      // Create first author
      await request(app)
        .post('/authors')
        .send({ name: 'Alice', email: 'alice@example.com' });

      // Try creating second author with same email
      const response = await request(app)
        .post('/authors')
        .send({ name: 'Bob', email: 'alice@example.com' });

      // Standard is 400 or 409
      expect([400, 409]).toContain(response.status);
    });

    test('GET /authors - should list all authors', async () => {
      await prisma.author.createMany({
        data: [
          { name: 'Alice', email: 'alice@example.com' },
          { name: 'Bob', email: 'bob@example.com' },
        ],
      });

      const response = await request(app).get('/authors');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(2);
      expect(response.body.map((a: any) => a.name)).toContain('Alice');
    });

    test('GET /authors/:id - should retrieve a specific author', async () => {
      const author = await prisma.author.create({
        data: { name: 'Charlie', email: 'charlie@example.com' },
      });

      const response = await request(app).get(`/authors/${author.id}`);
      expect(response.status).toBe(200);
      expect(response.body.name).toBe('Charlie');
    });

    test('GET /authors/:id - should return 404 if author does not exist', async () => {
      const response = await request(app).get('/authors/999999');
      expect(response.status).toBe(404);
    });

    test('PUT /authors/:id - should update author details', async () => {
      const author = await prisma.author.create({
        data: { name: 'Dave', email: 'dave@example.com' },
      });

      const response = await request(app)
        .put(`/authors/${author.id}`)
        .send({ name: 'David', email: 'david.new@example.com' });

      expect(response.status).toBe(200);
      expect(response.body.name).toBe('David');
      expect(response.body.email).toBe('david.new@example.com');
    });

    test('DELETE /authors/:id - should delete an author', async () => {
      const author = await prisma.author.create({
        data: { name: 'Eve', email: 'eve@example.com' },
      });

      const deleteRes = await request(app).delete(`/authors/${author.id}`);
      expect([200, 204]).toContain(deleteRes.status);

      const getRes = await request(app).get(`/authors/${author.id}`);
      expect(getRes.status).toBe(404);
    });

  });

  // --- Post Entity Tests ---
  describe('Post Endpoints & Relations', () => {
    
    test('POST /posts - should create a post linked to an author', async () => {
      const author = await prisma.author.create({
        data: { name: 'Author One', email: 'author1@example.com' },
      });

      const response = await request(app)
        .post('/posts')
        .send({
          title: 'Post Title',
          content: 'This is the post content.',
          author_id: author.id,
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.title).toBe('Post Title');
      expect(response.body.author_id).toBe(author.id);
    });

    test('POST /posts - should reject invalid author_id with 400', async () => {
      const response = await request(app)
        .post('/posts')
        .send({
          title: 'Orphaned Title',
          content: 'Orphaned Content',
          author_id: 999999, // Non-existent ID
        });

      expect(response.status).toBe(400);
    });

    test('GET /posts - should list all posts with nested author details (N+1 query check)', async () => {
      const author = await prisma.author.create({
        data: { name: 'Author One', email: 'author1@example.com' },
      });

      await prisma.post.create({
        data: {
          title: 'Post 1',
          content: 'Content 1',
          author_id: author.id,
        },
      });

      const response = await request(app).get('/posts');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body[0]).toHaveProperty('author');
      expect(response.body[0].author.name).toBe('Author One');
      expect(response.body[0].author.email).toBe('author1@example.com');
    });

    test('GET /posts?author_id={id} - should filter posts by author', async () => {
      const author1 = await prisma.author.create({
        data: { name: 'Author 1', email: 'a1@example.com' },
      });
      const author2 = await prisma.author.create({
        data: { name: 'Author 2', email: 'a2@example.com' },
      });

      await prisma.post.create({
        data: { title: 'P1', content: 'C1', author_id: author1.id },
      });
      await prisma.post.create({
        data: { title: 'P2', content: 'C2', author_id: author2.id },
      });

      const response = await request(app).get(`/posts?author_id=${author1.id}`);
      expect(response.status).toBe(200);
      expect(response.body.length).toBe(1);
      expect(response.body[0].author_id).toBe(author1.id);
      expect(response.body[0].author.name).toBe('Author 1');
    });

    test('GET /posts/:id - should retrieve a post with nested author', async () => {
      const author = await prisma.author.create({
        data: { name: 'Author Name', email: 'aname@example.com' },
      });

      const post = await prisma.post.create({
        data: { title: 'P', content: 'C', author_id: author.id },
      });

      const response = await request(app).get(`/posts/${post.id}`);
      expect(response.status).toBe(200);
      expect(response.body.title).toBe('P');
      expect(response.body.author.name).toBe('Author Name');
    });

    test('PUT /posts/:id - should update post details', async () => {
      const author = await prisma.author.create({
        data: { name: 'Author Name', email: 'aname@example.com' },
      });

      const post = await prisma.post.create({
        data: { title: 'Old Title', content: 'Old Content', author_id: author.id },
      });

      const response = await request(app)
        .put(`/posts/${post.id}`)
        .send({ title: 'New Title', content: 'New Content' });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('New Title');
      expect(response.body.content).toBe('New Content');
    });

    test('DELETE /posts/:id - should delete a post', async () => {
      const author = await prisma.author.create({
        data: { name: 'Author Name', email: 'aname@example.com' },
      });

      const post = await prisma.post.create({
        data: { title: 'P', content: 'C', author_id: author.id },
      });

      const deleteRes = await request(app).delete(`/posts/${post.id}`);
      expect([200, 204]).toContain(deleteRes.status);

      const getRes = await request(app).get(`/posts/${post.id}`);
      expect(getRes.status).toBe(404);
    });

  });

  // --- Nested Route & Cascade Delete Tests ---
  describe('Nested Routes & Cascade Delete', () => {

    test('GET /authors/:id/posts - should retrieve posts belonging to specific author', async () => {
      const author = await prisma.author.create({
        data: { name: 'Jane', email: 'jane@example.com' },
      });

      await prisma.post.createMany({
        data: [
          { title: 'Post A', content: 'Content A', author_id: author.id },
          { title: 'Post B', content: 'Content B', author_id: author.id },
        ],
      });

      const response = await request(app).get(`/authors/${author.id}/posts`);
      expect(response.status).toBe(200);
      expect(response.body.length).toBe(2);
      expect(response.body.map((p: any) => p.title)).toContain('Post A');
    });

    test('GET /authors/:id/posts - should return empty list if author exists but has no posts', async () => {
      const author = await prisma.author.create({
        data: { name: 'Jane', email: 'jane@example.com' },
      });

      const response = await request(app).get(`/authors/${author.id}/posts`);
      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    test('GET /authors/:id/posts - should return 404 if author does not exist', async () => {
      const response = await request(app).get('/authors/999999/posts');
      expect(response.status).toBe(404);
    });

    test('Cascade Delete - should delete all related posts when an author is deleted', async () => {
      // 1. Create Author
      const author = await prisma.author.create({
        data: { name: 'Target Author', email: 'target@example.com' },
      });

      // 2. Create Post for Author
      const post = await prisma.post.create({
        data: { title: 'Target Post', content: 'Target Content', author_id: author.id },
      });

      // Verify post exists
      const postCheck = await request(app).get(`/posts/${post.id}`);
      expect(postCheck.status).toBe(200);

      // 3. Delete Author
      const deleteAuthorRes = await request(app).delete(`/authors/${author.id}`);
      expect([200, 204]).toContain(deleteAuthorRes.status);

      // 4. Verify Post is deleted via cascade
      const postGetRes = await request(app).get(`/posts/${post.id}`);
      expect(postGetRes.status).toBe(404);
    });

  });

});
