import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { setAuth } from '../api';

export default function OAuthSuccess() {
  const nav = useNavigate();
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const token = hash.get('token');
    if (token) {
      setAuth(token);
      nav('/');
    } else {
      nav('/');
    }
  }, []);
  return <div className="p-8 text-white">Connecting your account...</div>
}
