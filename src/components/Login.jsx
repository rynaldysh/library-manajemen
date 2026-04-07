import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // === TAMBAHAN BARU: Pengecekan otomatis saat halaman dimuat ===
  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Tanya ke backend apakah ada session yang aktif
        const response = await axios.get('http://localhost:5000/api/auth-check', {
          withCredentials: true
        });
        
        // Jika response sukses (status 200), berarti user SUDAH login.
        // Langsung tendang/arahkan ke Dashboard!
        if (response.status === 200) {
          navigate('/dashboard');
        }
      } catch (err) {
        // Jika error (status 401), berarti belum login. 
        // Biarkan saja, jangan lakukan apa-apa agar form login tetap tampil.
      }
    };

    checkAuth();
  }, [navigate]);
  // ==============================================================

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:5000/api/login', 
        { username, password },
        { withCredentials: true }
      );
      
      if (response.status === 200) {
        navigate('/dashboard'); 
      }
    } catch (err) {
      setError(err.response?.data?.message || "Terjadi kesalahan server");
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '300px', margin: 'auto' }}>
      <h2>Login System</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      
      <form onSubmit={handleLogin}>
        <div style={{ marginBottom: '10px' }}>
          <label>Username:</label><br/>
          <input 
            type="text" 
            value={username}
            onChange={(e) => setUsername(e.target.value)} 
            required 
          />
        </div>
        <div style={{ marginBottom: '10px' }}>
          <label>Password:</label><br/>
          <input 
            type="password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)} 
            required 
          />
        </div>
        <button type="submit">Login</button>
      </form>
    </div>
  );
};

export default Login;