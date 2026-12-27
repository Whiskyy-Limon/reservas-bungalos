const { app, request, start, stop } = require('./setup');

beforeAll(start);
afterAll(stop);

describe('Autenticación', () => {
  test('registra un cliente y devuelve un token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'María', email: 'Maria@Test.pe', password: 'secreta123' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toMatchObject({ email: 'maria@test.pe', role: 'cliente' });
    expect(res.body.user.password).toBeUndefined();
  });

  test('no deja elegir el rol de administrador al registrarse', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Pícaro', email: 'picaro@test.pe', password: 'secreta123', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('cliente');
  });

  test('rechaza un correo repetido', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Otra', email: 'maria@test.pe', password: 'secreta123' });
    expect(res.status).toBe(409);
  });

  test('valida contraseña corta', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Corta', email: 'corta@test.pe', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe('password');
  });

  test('inicia sesión y lee su perfil con el token', async () => {
    const login = await request(app).post('/api/auth/login').send({ email: 'maria@test.pe', password: 'secreta123' });
    expect(login.status).toBe(200);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.name).toBe('María');
  });

  test('rechaza contraseña incorrecta y token falso', async () => {
    const bad = await request(app).post('/api/auth/login').send({ email: 'maria@test.pe', password: 'otra-cosa' });
    expect(bad.status).toBe(401);
    const me = await request(app).get('/api/auth/me').set('Authorization', 'Bearer token.falso.123');
    expect(me.status).toBe(401);
  });
});
