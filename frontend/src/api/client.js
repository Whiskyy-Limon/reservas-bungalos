import axios from 'axios';

export const TOKEN_KEY = 'bungalows_token';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Convierte cualquier error de la API en un mensaje legible para mostrar en pantalla.
export function errorMessage(err) {
  const data = err?.response?.data;
  if (data?.details?.length) return `${data.message}: ${data.details.map((d) => d.message).join(', ')}`;
  if (data?.message) return data.message;
  if (err?.code === 'ERR_NETWORK') return 'No hay conexión con el servidor. ¿Está encendida la API?';
  return 'Algo salió mal. Inténtalo otra vez';
}

export default api;
