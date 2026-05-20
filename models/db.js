const mysql = require('mysql');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',          // tài khoản MySQL trong XAMPP (mặc định là 'root')
    password: '',          // mật khẩu MySQL trong XAMPP (mặc định là trống)
    database: 'rfid_system'
});

db.connect((err) => {
    if (err) throw err;
    console.log('Đã kết nối MySQL!');
});

module.exports = db;
