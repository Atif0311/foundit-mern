process.env.JWT_SECRET = 'test_secret';
process.env.CLIENT_URL = 'http://localhost:5173';

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../server');

let mongod;

beforeAll(async () => {
  // Mongoose 9's MongoDB driver needs a compatible binary. Supplying the OS
  // runtime adapter also avoids Jest's VM blocking the driver's dynamic import.
  mongod = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
  await mongoose.connect(mongod.getUri(), {
    serverSelectionTimeoutMS: 10000,
    runtimeAdapters: { os: require('os') },
  });
  // Make sure unique indexes exist before tests rely on them
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

afterEach(async () => {
  if (mongoose.connection.readyState === 1) {
    for (const c of Object.values(mongoose.connection.collections)) await c.deleteMany({});
  }
});

const register = async (name, email = `${name}@test.com`, password = 'secret123') => {
  const res = await request(app).post('/api/auth/register').send({ name, email, password });
  return res.body.data; // { token, user }
};
const auth = (t) => ({ Authorization: `Bearer ${t}` });
const itemBody = (over = {}) => ({
  title: 'Black wallet',
  description: 'Leather wallet with a few cards inside',
  category: 'Wallets',
  type: 'found',
  location: 'Library, 2nd floor',
  date: new Date().toISOString(),
  ...over,
});
const makeItem = async (token, over) =>
  (await request(app).post('/api/items').set(auth(token)).send(itemBody(over))).body.data;

describe('Authentication', () => {
  test('registers a user and never returns the password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ann', email: 'ann@test.com', password: 'secret123' });
    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('stores a bcrypt hash, not the plain password', async () => {
    await register('ann');
    const user = await mongoose.model('User').findOne({ email: 'ann@test.com' }).select('+password');
    expect(user.password).not.toBe('secret123');
    expect(user.password.startsWith('$2')).toBe(true);
  });

  test('rejects duplicate email with 409', async () => {
    await register('ann');
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ann2', email: 'ANN@test.com', password: 'secret123' });
    expect(res.status).toBe(409);
  });

  test('rejects invalid registration input with 400', async () => {
    const bad = [
      { name: 'A', email: 'not-an-email', password: 'secret123' },
      { name: 'A', email: 'a@test.com', password: '123' },
      { email: 'a@test.com', password: 'secret123' },
    ];
    for (const body of bad) {
      expect((await request(app).post('/api/auth/register').send(body)).status).toBe(400);
    }
  });

  test('logs in with correct password, rejects wrong password and unknown email', async () => {
    await register('ann');
    const ok = await request(app).post('/api/auth/login').send({ email: 'ann@test.com', password: 'secret123' });
    expect(ok.status).toBe(200);
    const wrong = await request(app).post('/api/auth/login').send({ email: 'ann@test.com', password: 'nope' });
    expect(wrong.status).toBe(401);
    const unknown = await request(app).post('/api/auth/login').send({ email: 'x@test.com', password: 'secret123' });
    expect(unknown.status).toBe(401);
  });

  test('/me requires a valid token', async () => {
    const { token } = await register('ann');
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set(auth('garbage'))).status).toBe(401);
    const res = await request(app).get('/api/auth/me').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('ann@test.com');
  });
});

describe('Items', () => {
  test('requires auth to create; validates input', async () => {
    const { token } = await register('ann');
    expect((await request(app).post('/api/items').send(itemBody())).status).toBe(401);
    expect((await request(app).post('/api/items').set(auth(token)).send({})).status).toBe(400);
    const badCat = await request(app).post('/api/items').set(auth(token)).send(itemBody({ category: 'Nope' }));
    expect(badCat.status).toBe(400);
    const future = await request(app)
      .post('/api/items')
      .set(auth(token))
      .send(itemBody({ date: new Date(Date.now() + 10 * 86400000).toISOString() }));
    expect(future.status).toBe(400);
  });

  test('creates lost and found reports', async () => {
    const { token } = await register('ann');
    const lost = await request(app).post('/api/items').set(auth(token)).send(itemBody({ type: 'lost' }));
    const found = await request(app).post('/api/items').set(auth(token)).send(itemBody({ type: 'found' }));
    expect(lost.status).toBe(201);
    expect(lost.body.data.type).toBe('lost');
    expect(found.body.data.status).toBe('active');
  });

  test('client cannot spoof reportedBy', async () => {
    const ann = await register('ann');
    const bob = await register('bob');
    const item = (
      await request(app).post('/api/items').set(auth(ann.token)).send(itemBody({ reportedBy: bob.user.id }))
    ).body.data;
    expect(item.reportedBy).toBe(ann.user.id);
  });

  test('search and filters', async () => {
    const { token } = await register('ann');
    await makeItem(token, { title: 'Blue umbrella', category: 'Accessories', type: 'lost' });
    await makeItem(token, { title: 'Car keys', category: 'Keys', type: 'found' });
    await makeItem(token, { title: 'Laptop charger', category: 'Electronics', type: 'found' });

    const q = await request(app).get('/api/items?q=umbrella');
    expect(q.body.data).toHaveLength(1);
    const t = await request(app).get('/api/items?type=found');
    expect(t.body.data).toHaveLength(2);
    const c = await request(app).get('/api/items?category=Keys');
    expect(c.body.data).toHaveLength(1);
    const combo = await request(app).get('/api/items?type=found&category=Electronics&q=charger');
    expect(combo.body.data).toHaveLength(1);
    expect((await request(app).get('/api/items?type=bogus')).status).toBe(400);
    // regex characters are escaped, not interpreted
    expect((await request(app).get('/api/items?q=(')).status).toBe(200);
  });

  test('get by id: 200, 404, 400 for malformed id', async () => {
    const { token } = await register('ann');
    const item = await makeItem(token);
    expect((await request(app).get(`/api/items/${item._id}`)).status).toBe(200);
    expect((await request(app).get(`/api/items/${new mongoose.Types.ObjectId()}`)).status).toBe(404);
    expect((await request(app).get('/api/items/not-an-id')).status).toBe(400);
  });

  test('owner can edit and delete; others get 403', async () => {
    const ann = await register('ann');
    const bob = await register('bob');
    const item = await makeItem(ann.token);

    const stranger = await request(app).put(`/api/items/${item._id}`).set(auth(bob.token)).send({ title: 'Hacked' });
    expect(stranger.status).toBe(403);
    expect((await request(app).delete(`/api/items/${item._id}`).set(auth(bob.token))).status).toBe(403);

    const edit = await request(app).put(`/api/items/${item._id}`).set(auth(ann.token)).send({ title: 'Brown wallet' });
    expect(edit.status).toBe(200);
    expect(edit.body.data.title).toBe('Brown wallet');
    const invalid = await request(app).put(`/api/items/${item._id}`).set(auth(ann.token)).send({ title: 'x' });
    expect(invalid.status).toBe(400);

    expect((await request(app).delete(`/api/items/${item._id}`).set(auth(ann.token))).status).toBe(200);
    expect((await request(app).get(`/api/items/${item._id}`)).status).toBe(404);
  });
});

describe('Claims', () => {
  const setup = async () => {
    const finder = await register('finder');
    const claimant = await register('claimant');
    const item = await makeItem(finder.token);
    return { finder, claimant, item };
  };
  const claim = (token, itemId, message = 'This is my wallet, it has my ID card') =>
    request(app).post('/api/claims').set(auth(token)).send({ itemId, message });

  test('requires auth', async () => {
    expect((await request(app).post('/api/claims').send({})).status).toBe(401);
    expect((await request(app).get('/api/claims/my')).status).toBe(401);
  });

  test('creates a claim; validates message', async () => {
    const { claimant, item } = await setup();
    expect((await claim(claimant.token, item._id, 'short')).status).toBe(400);
    const res = await claim(claimant.token, item._id);
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('pending');
  });

  test('prevents duplicate claims (409)', async () => {
    const { claimant, item } = await setup();
    await claim(claimant.token, item._id);
    expect((await claim(claimant.token, item._id)).status).toBe(409);
  });

  test('prevents claiming own item and lost items', async () => {
    const { finder, claimant, item } = await setup();
    expect((await claim(finder.token, item._id)).status).toBe(403);
    const lost = await makeItem(finder.token, { type: 'lost' });
    expect((await claim(claimant.token, lost._id)).status).toBe(400);
  });

  test('owner sees received claims; claimant sees own; contact hidden until accepted', async () => {
    const { finder, claimant, item } = await setup();
    const c = (await claim(claimant.token, item._id)).body.data;

    const received = await request(app).get('/api/claims/received').set(auth(finder.token));
    expect(received.body.data).toHaveLength(1);
    const mine = await request(app).get('/api/claims/my').set(auth(claimant.token));
    expect(mine.body.data[0].owner.email).toBeUndefined();

    await request(app).put(`/api/claims/${c._id}`).set(auth(finder.token)).send({ status: 'accepted' });
    const after = await request(app).get('/api/claims/my').set(auth(claimant.token));
    expect(after.body.data[0].owner.email).toBe('finder@test.com');
  });

  test('only the item owner can accept/reject; invalid status rejected', async () => {
    const { finder, claimant, item } = await setup();
    const c = (await claim(claimant.token, item._id)).body.data;
    const byClaimant = await request(app).put(`/api/claims/${c._id}`).set(auth(claimant.token)).send({ status: 'accepted' });
    expect(byClaimant.status).toBe(403);
    const bad = await request(app).put(`/api/claims/${c._id}`).set(auth(finder.token)).send({ status: 'maybe' });
    expect(bad.status).toBe(400);
  });

  test('accepting marks item claimed and rejects other pending claims', async () => {
    const { finder, claimant, item } = await setup();
    const other = await register('other');
    const c1 = (await claim(claimant.token, item._id)).body.data;
    const c2 = (await claim(other.token, item._id)).body.data;

    const acc = await request(app).put(`/api/claims/${c1._id}`).set(auth(finder.token)).send({ status: 'accepted' });
    expect(acc.status).toBe(200);
    expect(acc.body.data.status).toBe('accepted');

    expect((await request(app).get(`/api/items/${item._id}`)).body.data.status).toBe('claimed');
    const second = await mongoose.model('Claim').findById(c2._id);
    expect(second.status).toBe('rejected');
    // already-decided claims cannot be changed again
    const again = await request(app).put(`/api/claims/${c1._id}`).set(auth(finder.token)).send({ status: 'rejected' });
    expect(again.status).toBe(400);
  });

  test('rejecting keeps item active', async () => {
    const { finder, claimant, item } = await setup();
    const c = (await claim(claimant.token, item._id)).body.data;
    await request(app).put(`/api/claims/${c._id}`).set(auth(finder.token)).send({ status: 'rejected' });
    expect((await request(app).get(`/api/items/${item._id}`)).body.data.status).toBe('active');
  });

  test('deleting an item removes its claims', async () => {
    const { finder, claimant, item } = await setup();
    await claim(claimant.token, item._id);
    await request(app).delete(`/api/items/${item._id}`).set(auth(finder.token));
    expect(await mongoose.model('Claim').countDocuments()).toBe(0);
  });
});

describe('Misc', () => {
  test('unknown route returns JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
