import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [dataAplikasi, setDataAplikasi] = useState([]); 
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const [searchJudul, setSearchJudul] = useState('');
  const [searchPeminjam, setSearchPeminjam] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5); 

  const [selectedIds, setSelectedIds] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [isClosing, setIsClosing] = useState(false); 
  const [isDeletingAll, setIsDeletingAll] = useState(false);

  const [dialog, setDialog] = useState({
    isOpen: false, type: 'alert', title: '', message: '', onConfirm: null 
  });

  const [formData, setFormData] = useState({
    id: '', nama: '', nama_peminjam: '', tanggal_pinjam: '', tanggal_kembali: ''
  });

  const getCurrentDateTime = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`; 
  };

  const formatDisplayTime = (timeString) => {
    if (!timeString) return "";
    if (timeString === "----") return "Belum Kembali";
    return timeString.replace('T', ' Jam '); 
  };

  const fetchData = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/data', { withCredentials: true });
      const sortedData = response.data.sort((a, b) => b._id.localeCompare(a._id));
      setDataAplikasi(sortedData);
    } catch (err) {
      console.log("Gagal mengambil data", err);
    }
  };

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/auth-check', { withCredentials: true });
        setUser(response.data.user);
        fetchData(); 
        setLoading(false);
      } catch (err) {
        navigate('/');
      }
    };
    checkAuth();
  }, [navigate]);

  const filteredData = dataAplikasi.filter((item) => {
    const matchJudul = item.nama.toLowerCase().includes(searchJudul.toLowerCase());
    const matchPeminjam = item.nama_peminjam.toLowerCase().includes(searchPeminjam.toLowerCase());
    return matchJudul && matchPeminjam;
  });

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchJudul, searchPeminjam, itemsPerPage]);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const showDialog = (type, title, message, onConfirm = null) => {
    setDialog({ isOpen: true, type, title, message, onConfirm });
  };
  const closeDialog = () => {
    setDialog({ ...dialog, isOpen: false });
  };

  const openCreateForm = () => {
    setIsClosing(false); 
    setFormData({ id: '', nama: '', nama_peminjam: '', tanggal_pinjam: getCurrentDateTime(), tanggal_kembali: '' });
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setIsClosing(false); 
    setFormData({ 
      id: item._id, nama: item.nama || '', nama_peminjam: item.nama_peminjam || '', 
      tanggal_pinjam: item.tanggal_pinjam || '', 
      tanggal_kembali: item.tanggal_kembali === "----" ? '' : (item.tanggal_kembali || '') 
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setIsClosing(true); 
    setTimeout(() => {
      setShowForm(false); 
      setIsClosing(false); 
    }, 400); 
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const finalTanggalKembali = formData.tanggal_kembali === '' ? '----' : formData.tanggal_kembali;
    const payload = { ...formData, tanggal_kembali: finalTanggalKembali };
    try {
      if (formData.id) {
        await axios.put(`http://localhost:5000/api/data/${formData.id}`, payload, { withCredentials: true });
      } else {
        await axios.post('http://localhost:5000/api/data', payload, { withCredentials: true });
      }
      fetchData();
      closeForm(); 
    } catch (err) { 
      showDialog('alert', 'Error', 'Gagal menyimpan data!'); 
    }
  };

  const handleReturnBook = (item) => {
    showDialog('confirm', 'Konfirmasi Pengembalian', `Tandai buku "${item.nama}" sudah dikembalikan sekarang?`, async () => {
      try {
        await axios.put(`http://localhost:5000/api/data/${item._id}`, 
          { ...item, tanggal_kembali: getCurrentDateTime() }, 
          { withCredentials: true }
        );
        fetchData(); 
      } catch (err) { showDialog('alert', 'Error', 'Gagal memproses pengembalian buku!'); }
    });
  };

  const handleDeleteItem = (id) => {
    showDialog('confirm', 'Hapus Data', 'Yakin ingin menghapus data peminjaman ini?', async () => {
      try {
        await axios.delete(`http://localhost:5000/api/data/${id}`, { withCredentials: true });
        setSelectedIds(selectedIds.filter(selectedId => selectedId !== id));
        fetchData(); 
      } catch (err) { showDialog('alert', 'Error', 'Gagal menghapus data!'); }
    });
  };

  const handleDeleteAll = () => {
    if (dataAplikasi.length === 0) {
      return showDialog('alert', 'Informasi', 'Riwayat peminjaman sudah kosong!');
    }
    showDialog('confirm', 'Peringatan Bahaya', 'Yakin ingin menghapus SEMUA data peminjaman? Tindakan ini tidak bisa dibatalkan.', () => {
      setIsDeletingAll(true); 
      setTimeout(async () => {
        try {
          await axios.delete('http://localhost:5000/api/data/all', { withCredentials: true });
          setSelectedIds([]); 
          await fetchData(); 
        } catch (err) {
          showDialog('alert', 'Error', 'Gagal menghapus data!');
        } finally {
          setIsDeletingAll(false); 
        }
      }, 500); 
    });
  };
  
  const toggleSelection = (id) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((item_id) => item_id !== id) : [...prev, id]);
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const currentIds = currentItems.map((item) => item._id);
      const combined = Array.from(new Set([...selectedIds, ...currentIds]));
      setSelectedIds(combined);
    } else {
      const currentIds = currentItems.map((item) => item._id);
      setSelectedIds(selectedIds.filter((id) => !currentIds.includes(id)));
    }
  };

  const handleDeleteSelected = () => {
    showDialog('confirm', 'Hapus Banyak Data', `Yakin ingin menghapus ${selectedIds.length} data yang dipilih?`, async () => {
      try {
        await Promise.all(selectedIds.map(id => axios.delete(`http://localhost:5000/api/data/${id}`, { withCredentials: true })));
        setSelectedIds([]); 
        fetchData(); 
      } catch (err) {
        showDialog('alert', 'Error', 'Terjadi kesalahan saat menghapus beberapa data!');
      }
    });
  };

  const handleLogout = async () => {
    showDialog('confirm', 'Logout', 'Yakin ingin keluar dari dashboard?', async () => {
      try {
        await axios.post('http://localhost:5000/api/logout', {}, { withCredentials: true });
        navigate('/'); 
      } catch (err) { showDialog('alert', 'Error', 'Gagal logout'); }
    });
  };

  if (loading) return <h3 style={{ textAlign: 'center', marginTop: '50px', color: '#555' }}>Memuat data...</h3>;

  const isAllCurrentItemsSelected = currentItems.length > 0 && currentItems.every(item => selectedIds.includes(item._id));

  return (
    <div style={{ backgroundColor: '#f4f6f9', minHeight: '100vh', display: 'flex', flexDirection: 'column', boxSizing: 'border-box', fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif' }}>
      
      {/* === KUMPULAN CSS ANIMASI BARU === */}
      <style>
        {`
          @keyframes fadeInOverlay { from { opacity: 0; } to { opacity: 1; } }
          @keyframes fadeOutOverlay { from { opacity: 1; } to { opacity: 0; } }
          @keyframes popInModal { from { opacity: 0; transform: scale(0.9) translateY(-30px); } to { opacity: 1; transform: scale(1) translateY(0); } }
          @keyframes popOutModal { from { opacity: 1; transform: scale(1) translateY(0); } to { opacity: 0; transform: scale(0.9) translateY(-30px); } }
          @keyframes wipeOutRows {
            0% { opacity: 1; transform: scale(1) translateY(0); background-color: transparent; }
            40% { background-color: #f8d7da; transform: scale(0.98) translateY(5px); }
            100% { opacity: 0; transform: scale(0.9) translateY(40px); filter: blur(2px); }
          }
          
          /* Animasi Tombol Muncul Memantul (Zoom In -> Zoom Out dikit) */
          @keyframes btnPopIn {
            0% { transform: scale(0); opacity: 0; }
            60% { transform: scale(1.15); opacity: 1; }
            100% { transform: scale(1); opacity: 1; }
          }

          /* Kelas Dasar untuk semua tombol agar bisa Zoom saat di Hover */
          .btn-zoom {
            transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.2s ease;
          }
          /* Efek saat Kursor Masuk (Hover) -> Zoom In */
          .btn-zoom:not(:disabled):hover {
            transform: scale(1.08);
            box-shadow: 0 4px 8px rgba(0,0,0,0.15);
            z-index: 10;
          }
          /* Efek saat Tombol Diklik (Active) -> Zoom Out / Mendem */
          .btn-zoom:not(:disabled):active {
            transform: scale(0.92);
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }

          /* Kelas Khusus untuk Tombol yang baru muncul (Hapus Terpilih) */
          .btn-muncul {
            animation: btnPopIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
          }
        `}
      </style>

      {/* NAVBAR */}
      <div style={{ background: '#2c3e50', padding: '15px 30px', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', zIndex: 10 }}>
        <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: '600' }}>📚 SiPerpus Admin</h2>
        <div>
          <span style={{ fontSize: '0.9rem' }}>Halo, <strong>{user?.username}</strong></span>
          <button className="btn-zoom" onClick={handleLogout} style={{ marginLeft: '15px', padding: '6px 15px', background: '#e74c3c', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Logout</button>
        </div>
      </div>

      <div style={{ flex: 1, padding: '20px' }}>
        <div style={{ background: '#ffffff', borderRadius: '8px', padding: '20px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
          
          <div style={{ margin: '0 0 20px 0', display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
            <div>
              <button className="btn-zoom" onClick={openCreateForm} style={{ padding: '10px 16px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', marginRight: '10px', fontWeight: 'bold' }}>
                + Pinjam Buku Baru
              </button>
              <button className="btn-zoom" onClick={handleDeleteAll} style={{ padding: '10px 16px', background: '#c0392b', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', marginRight: '10px', fontWeight: 'bold' }}>
                🗑 Bersihkan Riwayat
              </button>
              
              {/* === TOMBOL HAPUS TERPILIH DENGAN KELAS btn-muncul === */}
              {selectedIds.length > 0 && (
                <button className="btn-zoom btn-muncul" onClick={handleDeleteSelected} style={{ padding: '10px 16px', background: '#e67e22', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>
                  Hapus Terpilih ({selectedIds.length})
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <input type="text" placeholder="🔍 Cari Judul..." value={searchJudul} onChange={(e) => setSearchJudul(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: '1px solid #ced4da', outline: 'none', backgroundColor: '#f8f9fa' }} />
              <input type="text" placeholder="👤 Cari Peminjam..." value={searchPeminjam} onChange={(e) => setSearchPeminjam(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: '1px solid #ced4da', outline: 'none', backgroundColor: '#f8f9fa' }} />
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.95rem' }}>
              <thead>
                <tr style={{ background: '#f8f9fa', color: '#495057', borderBottom: '2px solid #dee2e6' }}>
                  <th style={{ padding: '12px', textAlign: 'center', width: '3%' }}>
                    <input type="checkbox" checked={isAllCurrentItemsSelected} onChange={handleSelectAll} style={{ cursor: 'pointer', transform: 'scale(1.2)' }} />
                  </th>
                  <th style={{ padding: '12px' }}>No</th>
                  <th style={{ padding: '12px' }}>Judul Buku</th>
                  <th style={{ padding: '12px' }}>Peminjam</th>
                  <th style={{ padding: '12px' }}>Waktu Pinjam</th>
                  <th style={{ padding: '12px' }}>Status / Kembali</th>
                  <th style={{ padding: '12px', textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              
              <tbody style={{ 
                animation: isDeletingAll ? 'wipeOutRows 0.5s cubic-bezier(0.55, 0.085, 0.68, 0.53) forwards' : 'none',
                display: isDeletingAll ? 'block' : 'table-row-group', width: '100%'
              }}>
                {currentItems.length === 0 ? (
                  <tr><td colSpan="7" style={{ textAlign: 'center', padding: '30px', color: '#6c757d' }}>Tidak ada data yang ditemukan.</td></tr>
                ) : (
                  currentItems.map((item, index) => {
                    const isReturned = item.tanggal_kembali !== "----";
                    return (
                      <tr key={item._id} style={{ backgroundColor: selectedIds.includes(item._id) ? '#fff3cd' : 'transparent', borderBottom: '1px solid #e9ecef', transition: '0.2s', display: isDeletingAll ? 'table' : 'table-row', width: '100%', tableLayout: 'fixed' }}>
                        <td style={{ padding: '12px', textAlign: 'center' }}>
                          <input type="checkbox" checked={selectedIds.includes(item._id)} onChange={() => toggleSelection(item._id)} style={{ cursor: 'pointer', transform: 'scale(1.2)' }} />
                        </td>
                        <td style={{ padding: '12px' }}>{indexOfFirstItem + index + 1}</td>
                        <td style={{ padding: '12px', fontWeight: '500', color: '#2c3e50' }}>{item.nama}</td>
                        <td style={{ padding: '12px' }}>{item.nama_peminjam}</td>
                        <td style={{ padding: '12px', color: '#6c757d' }}>{formatDisplayTime(item.tanggal_pinjam)}</td>
                        <td style={{ padding: '12px' }}>
                          <span style={{ 
                            padding: '5px 10px', borderRadius: '12px', fontSize: '0.85rem', fontWeight: 'bold',
                            backgroundColor: isReturned ? '#d4edda' : '#f8d7da', color: isReturned ? '#155724' : '#721c24'
                          }}>
                            {formatDisplayTime(item.tanggal_kembali)}
                          </span>
                        </td>
                        <td style={{ padding: '12px', textAlign: 'center' }}>
                          {!isReturned && (
                            <button className="btn-zoom" onClick={() => handleReturnBook(item)} style={{ padding: '6px 10px', background: '#17a2b8', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', marginRight: '5px', fontSize: '0.85rem' }}>✔</button>
                          )}
                          <button className="btn-zoom" onClick={() => openEditForm(item)} style={{ padding: '6px 10px', background: '#3498db', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', marginRight: '5px', fontSize: '0.85rem' }}>Edit</button>
                          <button className="btn-zoom" onClick={() => handleDeleteItem(item._id)} style={{ padding: '6px 10px', background: '#e74c3c', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem' }}>Del</button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div style={{ background: '#ffffff', padding: '15px 30px', borderTop: '1px solid #dee2e6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem', color: '#495057', boxShadow: '0 -2px 5px rgba(0,0,0,0.02)' }}>
        <div>
          <span>Tampilkan: </span>
          <select value={itemsPerPage} onChange={(e) => setItemsPerPage(Number(e.target.value))} style={{ padding: '6px', borderRadius: '4px', border: '1px solid #ced4da', outline: 'none' }}>
            <option value="5">5 baris</option>
            <option value="10">10 baris</option>
            <option value="20">20 baris</option>
          </select>
        </div>
        <div>
          <button className="btn-zoom" disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)} style={{ padding: '6px 12px', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', borderRadius: '4px', border: '1px solid #ced4da', background: currentPage === 1 ? '#e9ecef' : 'white', color: currentPage === 1 ? '#adb5bd' : '#212529' }}>Prev</button>
          <span style={{ margin: '0 15px' }}>Halaman <strong>{currentPage}</strong> dari {totalPages || 1}</span>
          <button className="btn-zoom" disabled={currentPage === totalPages || totalPages === 0} onClick={() => setCurrentPage(currentPage + 1)} style={{ padding: '6px 12px', cursor: currentPage === totalPages || totalPages === 0 ? 'not-allowed' : 'pointer', borderRadius: '4px', border: '1px solid #ced4da', background: currentPage === totalPages || totalPages === 0 ? '#e9ecef' : 'white', color: currentPage === totalPages || totalPages === 0 ? '#adb5bd' : '#212529' }}>Next</button>
        </div>
      </div>

      {/* MODAL POPUP FORM (Tambah/Edit) */}
      {showForm && (
        <div style={{ 
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', 
          backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000,
          animation: isClosing ? 'fadeOutOverlay 0.4s ease forwards' : 'fadeInOverlay 0.3s ease-out forwards'
        }}>
          <div style={{ 
            background: 'white', padding: '25px', borderRadius: '10px', width: '400px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
            animation: isClosing ? 'popOutModal 0.4s ease-in forwards' : 'popInModal 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards'
          }}>
            <h3 style={{ marginTop: 0, marginBottom: '20px', color: '#2c3e50', borderBottom: '2px solid #f4f6f9', paddingBottom: '10px' }}>
              {formData.id ? '✏️ Edit Data' : '📖 Tambah Peminjaman'}
            </h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', color: '#495057', fontSize: '0.9rem' }}>Judul Buku:</label>
                <input type="text" name="nama" value={formData.nama} onChange={handleInputChange} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ced4da', boxSizing: 'border-box' }} />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', color: '#495057', fontSize: '0.9rem' }}>Nama Peminjam:</label>
                <input type="text" name="nama_peminjam" value={formData.nama_peminjam} onChange={handleInputChange} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ced4da', boxSizing: 'border-box' }} />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', color: '#495057', fontSize: '0.9rem' }}>Waktu Pinjam:</label>
                <input type="datetime-local" name="tanggal_pinjam" value={formData.tanggal_pinjam} onChange={handleInputChange} required disabled={formData.id !== ''} style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ced4da', backgroundColor: formData.id ? '#e9ecef' : 'white', boxSizing: 'border-box' }} />
              </div>
              <div style={{ marginBottom: '25px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', color: '#495057', fontSize: '0.9rem' }}>Waktu Kembali:</label>
                <input type="datetime-local" name="tanggal_kembali" value={formData.tanggal_kembali} onChange={handleInputChange} disabled={formData.id !== ''} style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ced4da', backgroundColor: formData.id ? '#e9ecef' : 'white', boxSizing: 'border-box' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button className="btn-zoom" type="button" onClick={closeForm} style={{ padding: '10px 15px', cursor: 'pointer', background: '#e9ecef', border: 'none', borderRadius: '5px', fontWeight: 'bold', color: '#495057' }}>Batal</button>
                <button className="btn-zoom" type="submit" style={{ padding: '10px 20px', background: '#28a745', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>Simpan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL POPUP DIALOG KUSTOM */}
      {dialog.isOpen && (
        <div style={{ 
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', 
          backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000,
          animation: 'fadeInOverlay 0.2s ease-out forwards'
        }}>
          <div style={{ 
            background: 'white', padding: '25px', borderRadius: '8px', width: '350px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
            animation: 'popInModal 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards', textAlign: 'center'
          }}>
            <div style={{ fontSize: '3rem', marginBottom: '10px' }}>
              {dialog.type === 'confirm' ? '⚠️' : 'ℹ️'}
            </div>
            
            <h3 style={{ marginTop: 0, marginBottom: '10px', color: '#2c3e50', fontSize: '1.2rem' }}>
              {dialog.title}
            </h3>
            
            <p style={{ color: '#6c757d', marginBottom: '25px', lineHeight: '1.5', fontSize: '0.95rem' }}>
              {dialog.message}
            </p>
            
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
              {dialog.type === 'confirm' && (
                <button className="btn-zoom" onClick={closeDialog} style={{ padding: '8px 20px', cursor: 'pointer', background: '#e9ecef', border: 'none', borderRadius: '5px', fontWeight: 'bold', color: '#495057' }}>
                  Batal
                </button>
              )}
              <button 
                className="btn-zoom"
                onClick={() => { if (dialog.onConfirm) dialog.onConfirm(); closeDialog(); }} 
                style={{ padding: '8px 20px', background: dialog.type === 'confirm' ? '#e74c3c' : '#3498db', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                {dialog.type === 'confirm' ? 'Ya, Lanjutkan' : 'Mengerti'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Dashboard;