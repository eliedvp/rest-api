const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');

// Aucun accès à une vraie base : les méthodes du modèle sont simulées.
const validId = new mongoose.Types.ObjectId().toString();

afterEach(() => {
  jest.restoreAllMocks();
});

describe('GET /api/users', () => {
  it('retourne la liste des utilisateurs', async () => {
    jest.spyOn(User, 'find').mockResolvedValue([{ name: 'Awa', email: 'awa@example.com' }]);

    const res = await request(app).get('/api/users');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ name: 'Awa', email: 'awa@example.com' }]);
  });

  it("renvoie 500 sans exposer l'erreur interne", async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(User, 'find').mockRejectedValue(new Error('détail interne'));

    const res = await request(app).get('/api/users');

    expect(res.status).toBe(500);
    expect(res.body.message).toBe('Internal server error');
  });
});

describe('POST /api/users', () => {
  it('crée un utilisateur valide', async () => {
    jest.spyOn(User.prototype, 'save').mockImplementation(function () {
      return Promise.resolve(this);
    });

    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Awa', age: 25, email: 'awa@example.com' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Awa', age: 25, email: 'awa@example.com' });
    expect(res.body._id).toBeDefined();
  });

  it('refuse un utilisateur sans email (400)', async () => {
    // Pas de mock : la validation du schéma échoue avant tout accès à la base.
    const res = await request(app).post('/api/users').send({ name: 'Awa' });

    expect(res.status).toBe(400);
  });

  it('renvoie 409 si l’email existe déjà', async () => {
    jest
      .spyOn(User.prototype, 'save')
      .mockRejectedValue(Object.assign(new Error('E11000'), { code: 11000 }));

    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Awa', email: 'awa@example.com' });

    expect(res.status).toBe(409);
  });

  it('renvoie 400 pour un JSON mal formé', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Content-Type', 'application/json')
      .send('{mauvais json');

    expect(res.status).toBe(400);
    expect(res.text).not.toMatch(/at .*\.js/);
  });
});

describe('PUT /api/users/:id', () => {
  it('modifie un utilisateur existant', async () => {
    jest.spyOn(User, 'findByIdAndUpdate').mockResolvedValue({ name: 'Awa', age: 26 });

    const res = await request(app).put(`/api/users/${validId}`).send({ age: 26 });

    expect(res.status).toBe(200);
    expect(res.body.age).toBe(26);
    expect(User.findByIdAndUpdate).toHaveBeenCalledWith(validId, { age: 26 }, { new: true, runValidators: true });
  });

  it('ignore les opérateurs MongoDB et les champs inconnus', async () => {
    jest.spyOn(User, 'findByIdAndUpdate').mockResolvedValue({ name: 'Awa', age: 26 });

    const res = await request(app)
      .put(`/api/users/${validId}`)
      .send({ age: 26, $unset: { email: '' }, $rename: { name: 'x' }, role: 'admin' });

    expect(res.status).toBe(200);
    expect(User.findByIdAndUpdate).toHaveBeenCalledWith(validId, { age: 26 }, { new: true, runValidators: true });
  });

  it("renvoie 404 si l'utilisateur n'existe pas", async () => {
    jest.spyOn(User, 'findByIdAndUpdate').mockResolvedValue(null);

    const res = await request(app).put(`/api/users/${validId}`).send({ age: 26 });

    expect(res.status).toBe(404);
  });

  it('renvoie 400 pour un identifiant invalide', async () => {
    const res = await request(app).put('/api/users/abc').send({ age: 26 });

    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/users/:id', () => {
  it('supprime un utilisateur existant', async () => {
    jest.spyOn(User, 'findByIdAndDelete').mockResolvedValue({ _id: validId });

    const res = await request(app).delete(`/api/users/${validId}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('User deleted successfully');
  });

  it("renvoie 404 si l'utilisateur n'existe pas", async () => {
    jest.spyOn(User, 'findByIdAndDelete').mockResolvedValue(null);

    const res = await request(app).delete(`/api/users/${validId}`);

    expect(res.status).toBe(404);
  });
});
