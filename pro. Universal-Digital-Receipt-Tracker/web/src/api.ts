import axios from 'axios';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export const api = axios.create({
  baseURL: API_URL,
});

export function setAuth(token: string) {
  api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  localStorage.setItem('udrt_token', token);
}

export function getToken() {
  return localStorage.getItem('udrt_token');
}

const t = getToken();
if (t) setAuth(t);
