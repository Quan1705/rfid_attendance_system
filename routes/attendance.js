const express = require('express');
const router = express.Router();
const db = require('../models/db');  // Module kết nối MySQL

// Lấy lịch sử điểm danh
router.get('/', (req, res) => {
    const query = "SELECT * FROM attendance";
    db.query(query, (err, results) => {
        if (err) return res.status(500).send(err);
        res.send(results);
    });
});

module.exports = router;
