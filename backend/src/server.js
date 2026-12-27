const env = require('./config/env');
const app = require('./app');
const { connectDB } = require('./config/db');

async function start() {
  try {
    await connectDB();
    console.log('✔ Conectado a MongoDB');
    app.listen(env.port, () => console.log(`✔ API escuchando en http://localhost:${env.port}/api`));
  } catch (err) {
    console.error('✖ No se pudo iniciar la API:', err.message);
    process.exit(1);
  }
}

start();
