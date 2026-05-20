const express = require('express');
const router = express.Router();
const db = require('../models/db');  // Module kết nối MySQL

// Thêm người dùng
router.post('/', (req, res) => {
    const { name, rfid } = req.body;
    const query = "INSERT INTO users (name, rfid) VALUES (?, ?)";
    db.query(query, [name, rfid], (err, result) => {
        if (err) return res.status(500).send(err);
        res.send({ message: 'Người dùng đã được thêm thành công!' });
    });
});

// Lấy danh sách người dùng
router.get('/', (req, res) => {
    const query = "SELECT * FROM users";
    db.query(query, (err, results) => {
        if (err) return res.status(500).send(err);
        res.send(results);
    });
});

module.exports = router;
