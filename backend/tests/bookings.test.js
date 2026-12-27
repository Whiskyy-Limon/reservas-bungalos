const { app, request, start, stop, makeUsersAndBungalow, inDays } = require('./setup');
const Booking = require('../src/models/Booking');

let ctx;
const auth = (token) => ({ Authorization: `Bearer ${token}` });
const goodCard = { cardNumber: '4242 4242 4242 4242', cardName: 'Cliente Uno', expiry: '12/30', cvv: '123' };

function book(token, body) {
  return request(app)
    .post('/api/bookings')
    .set(auth(token))
    .send({ bungalowId: ctx.bungalow.id, guests: 2, ...body });
}

beforeAll(async () => {
  await start();
  ctx = await makeUsersAndBungalow();
});
afterAll(stop);

describe('Reservas', () => {
  let first;

  test('crea una reserva pendiente con el total calculado', async () => {
    const res = await book(ctx.uno, { checkIn: inDays(10), checkOut: inDays(13) });
    expect(res.status).toBe(201);
    expect(res.body.item).toMatchObject({ status: 'pendiente', nights: 3, totalPrice: 600 });
    first = res.body.item;
  });

  test('no permite reservas que se cruzan', async () => {
    const res = await book(ctx.dos, { checkIn: inDays(12), checkOut: inDays(15) });
    expect(res.status).toBe(409);
  });

  test('permite llegar el mismo día que sale el huésped anterior', async () => {
    const res = await book(ctx.dos, { checkIn: inDays(13), checkOut: inDays(14) });
    expect(res.status).toBe(201);
  });

  test('si dos personas reservan a la vez las mismas fechas, solo una lo logra', async () => {
    const results = await Promise.all([
      book(ctx.uno, { checkIn: inDays(40), checkOut: inDays(43) }),
      book(ctx.dos, { checkIn: inDays(41), checkOut: inDays(44) }),
      book(ctx.uno, { checkIn: inDays(42), checkOut: inDays(45) }),
    ]);
    const ok = results.filter((r) => r.status === 201);
    expect(ok).toHaveLength(1);
    results.filter((r) => r.status !== 201).forEach((r) => expect(r.status).toBe(409));
  });

  test('valida fechas pasadas, invertidas y exceso de huéspedes', async () => {
    expect((await book(ctx.uno, { checkIn: inDays(-2), checkOut: inDays(1) })).status).toBe(400);
    expect((await book(ctx.uno, { checkIn: inDays(20), checkOut: inDays(20) })).status).toBe(400);
    expect((await book(ctx.uno, { checkIn: '2026-02-30', checkOut: inDays(20) })).status).toBe(400);
    expect((await book(ctx.uno, { checkIn: inDays(20), checkOut: inDays(22), guests: 9 })).status).toBe(400);
  });

  test('el calendario muestra las noches ocupadas', async () => {
    const res = await request(app).get(
      `/api/bungalows/${ctx.bungalow.id}/availability?from=${inDays(0)}&to=${inDays(20)}`
    );
    expect(res.status).toBe(200);
    expect(res.body.bookedDates).toEqual([inDays(10), inDays(11), inDays(12), inDays(13)]);
  });

  test('la búsqueda por fechas oculta el bungaló ocupado', async () => {
    const busy = await request(app).get(`/api/bungalows?checkIn=${inDays(11)}&checkOut=${inDays(12)}`);
    expect(busy.body.items).toHaveLength(0);
    const free = await request(app).get(`/api/bungalows?checkIn=${inDays(60)}&checkOut=${inDays(62)}`);
    expect(free.body.items).toHaveLength(1);
  });

  test('otro cliente no puede ver ni pagar una reserva ajena', async () => {
    const view = await request(app).get(`/api/bookings/${first._id}`).set(auth(ctx.dos));
    expect(view.status).toBe(404);
    const pay = await request(app).post(`/api/bookings/${first._id}/pay`).set(auth(ctx.dos)).send(goodCard);
    expect(pay.status).toBe(404);
  });

  test('una tarjeta rechazada deja la reserva pendiente', async () => {
    const res = await request(app)
      .post(`/api/bookings/${first._id}/pay`)
      .set(auth(ctx.uno))
      .send({ ...goodCard, cardNumber: '4000 0000 0000 0002' });
    expect(res.status).toBe(402);
    const saved = await Booking.findById(first._id);
    expect(saved.status).toBe('pendiente');
    expect(saved.payment.status).toBe('fallido');
  });

  test('una tarjeta inválida se rechaza sin intentar el cobro', async () => {
    const res = await request(app)
      .post(`/api/bookings/${first._id}/pay`)
      .set(auth(ctx.uno))
      .send({ ...goodCard, cardNumber: '1234 5678 9012 3456' });
    expect(res.status).toBe(400);
  });

  test('el pago simulado confirma la reserva y guarda solo los últimos 4 dígitos', async () => {
    const res = await request(app).post(`/api/bookings/${first._id}/pay`).set(auth(ctx.uno)).send(goodCard);
    expect(res.status).toBe(200);
    expect(res.body.item.status).toBe('confirmada');
    expect(res.body.item.payment).toMatchObject({ status: 'pagado', brand: 'Visa', last4: '4242' });
    expect(JSON.stringify(res.body)).not.toContain('4242424242424242');
  });

  test('no se puede pagar dos veces', async () => {
    const res = await request(app).post(`/api/bookings/${first._id}/pay`).set(auth(ctx.uno)).send(goodCard);
    expect(res.status).toBe(400);
  });

  test('cancelar libera las fechas y marca el reembolso', async () => {
    const res = await request(app).patch(`/api/bookings/${first._id}/cancel`).set(auth(ctx.uno));
    expect(res.status).toBe(200);
    expect(res.body.item.status).toBe('cancelada');
    expect(res.body.item.payment.status).toBe('reembolsado');
    const again = await book(ctx.dos, { checkIn: inDays(10), checkOut: inDays(13) });
    expect(again.status).toBe(201);
  });

  test('el cliente no puede cancelar a menos de 2 días de la llegada, el admin sí', async () => {
    const created = await book(ctx.uno, { checkIn: inDays(1), checkOut: inDays(3) });
    expect(created.status).toBe(201);
    const id = created.body.item._id;
    await request(app).post(`/api/bookings/${id}/pay`).set(auth(ctx.uno)).send(goodCard);
    const byClient = await request(app).patch(`/api/bookings/${id}/cancel`).set(auth(ctx.uno));
    expect(byClient.status).toBe(400);
    const byAdmin = await request(app).patch(`/api/bookings/${id}/cancel`).set(auth(ctx.admin));
    expect(byAdmin.status).toBe(200);
  });

  test('una reserva sin pagar expira y libera sus fechas', async () => {
    const created = await book(ctx.uno, { checkIn: inDays(80), checkOut: inDays(82) });
    await Booking.updateOne({ _id: created.body.item._id }, { holdExpiresAt: new Date(Date.now() - 1000) });
    const other = await book(ctx.dos, { checkIn: inDays(80), checkOut: inDays(82) });
    expect(other.status).toBe(201);
    const expired = await Booking.findById(created.body.item._id);
    expect(expired.status).toBe('expirada');
  });

  test('"mis reservas" solo trae las del usuario', async () => {
    const res = await request(app).get('/api/bookings/mine').set(auth(ctx.dos));
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    res.body.items.forEach((b) => expect(b.user.email).toBe('dos@test.pe'));
  });
});

describe('Administración', () => {
  test('un cliente no entra al panel de administrador', async () => {
    expect((await request(app).get('/api/admin/stats').set(auth(ctx.uno))).status).toBe(403);
    const create = await request(app)
      .post('/api/bungalows')
      .set(auth(ctx.uno))
      .send({ name: 'Ilegal', description: 'No debería crearse', capacity: 2, pricePerNight: 100 });
    expect(create.status).toBe(403);
  });

  test('el admin crea, edita y desactiva bungalós', async () => {
    const created = await request(app)
      .post('/api/bungalows')
      .set(auth(ctx.admin))
      .send({ name: 'Bungaló Nuevo', description: 'Creado desde el panel', capacity: 2, pricePerNight: 150 });
    expect(created.status).toBe(201);
    const id = created.body.item._id;

    const updated = await request(app).put(`/api/bungalows/${id}`).set(auth(ctx.admin)).send({ pricePerNight: 175 });
    expect(updated.body.item.pricePerNight).toBe(175);

    const removed = await request(app).delete(`/api/bungalows/${id}`).set(auth(ctx.admin));
    expect(removed.status).toBe(200);
  });

  test('no se borra un bungaló con reservas activas', async () => {
    const res = await request(app).delete(`/api/bungalows/${ctx.bungalow.id}`).set(auth(ctx.admin));
    expect(res.status).toBe(409);
  });

  test('ve estadísticas y filtra reservas', async () => {
    const stats = await request(app).get('/api/admin/stats').set(auth(ctx.admin));
    expect(stats.status).toBe(200);
    expect(stats.body).toHaveProperty('revenue');
    expect(stats.body).toHaveProperty('occupancyThisMonth');

    const list = await request(app).get('/api/admin/bookings?status=cancelada').set(auth(ctx.admin));
    expect(list.status).toBe(200);
    list.body.items.forEach((b) => expect(b.status).toBe('cancelada'));
    expect(list.body.total).toBeGreaterThanOrEqual(2);
  });
});
