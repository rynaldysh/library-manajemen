const express = require('express');
const session = require('express-session');
const cors = require('cors');
const mongoose = require('mongoose'); 

const app = express();

app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true 
}));

app.use(express.json());

app.use(session({
    secret: 'rahasia-super-aman',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, 
        httpOnly: true,
        maxAge: 1000 * 60 * 60 * 24 
    }
}));

// ================= DATABASE MODELS =================
const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true }
});
const User = mongoose.model('User', userSchema);

// SKEMA DIUPDATE: Tambah nama_peminjam
const dataSchema = new mongoose.Schema({
    nama: String,            // Judul Buku
    nama_peminjam: String,
    tanggal_pinjam: String,  // FIELD BARU
    tanggal_kembali: String  // FIELD BARU
});
const DataItem = mongoose.model('DataItem', dataSchema);

// ================= KONEKSI MONGODB =================
mongoose.connect('mongodb://127.0.0.1:27017/db_belajar_crud')
    .then(async () => {
        console.log("✅ Berhasil terhubung ke MongoDB!");
        const cekUser = await User.findOne({ username: "admin" });
        if (!cekUser) {
            await User.create({ username: "admin", password: "password123" });
            console.log("👤 User 'admin' otomatis dibuat di database!");
        }
    })
    .catch(err => console.log("❌ Gagal terhubung ke MongoDB:", err));

// ================= ENDPOINT LOGIN/LOGOUT =================
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await User.findOne({ username: username });
        if (user && user.password === password) {
            req.session.user = { username: user.username, role: 'admin' };
            return res.status(200).json({ message: "Login berhasil!" });
        } else {
            return res.status(401).json({ message: "Username/password salah!" });
        }
    } catch (err) {
        console.error("💥 ERROR SAAT LOGIN:", err); 
        return res.status(500).json({ message: "Terjadi kesalahan server" });
    }
});

app.get('/api/auth-check', (req, res) => {
    if (req.session.user) return res.status(200).json({ loggedIn: true, user: req.session.user });
    return res.status(401).json({ loggedIn: false, message: "Tidak ada session" });
});

app.post('/api/logout', (req, res) => {
    req.session.destroy((err) => {
        res.clearCookie('connect.sid'); 
        return res.status(200).json({ message: "Logout berhasil" });
    });
});

// ================= ENDPOINT CRUD DATA =================
app.get('/api/data', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ message: "Akses Ditolak" });
    const data = await DataItem.find();
    res.status(200).json(data);
});

// CREATE 
app.post('/api/data', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ message: "Akses Ditolak" });
    // req.body sekarang akan menerima nama, deskripsi, DAN nama_peminjam
    const newData = await DataItem.create(req.body);
    res.status(201).json(newData);
});

// DELETE ALL
app.delete('/api/data/all', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ message: "Akses Ditolak" });
    await DataItem.deleteMany({});
    res.status(200).json({ message: "Semua data dihapus" });
});

// DELETE ONE
app.delete('/api/data/:id', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ message: "Akses Ditolak" });
    await DataItem.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: "Data dihapus" });
});

// UPDATE
// 3. UPDATE (Edit data peminjaman berdasarkan ID)
app.put('/api/data/:id', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ message: "Akses Ditolak" });
    
    const { nama, nama_peminjam, tanggal_pinjam, tanggal_kembali } = req.body;
    try {
        const updatedData = await DataItem.findByIdAndUpdate(
            req.params.id, 
            { 
                nama: nama, 
                nama_peminjam: nama_peminjam, 
                tanggal_pinjam: tanggal_pinjam, 
                tanggal_kembali: tanggal_kembali 
            },
            // === BAGIAN INI YANG KITA UBAH ===
            { returnDocument: 'after' } 
        );
        res.status(200).json(updatedData);
    } catch (err) {
        res.status(500).json({ message: "Gagal mengupdate data" });
    }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server berjalan di http://localhost:${PORT}`));