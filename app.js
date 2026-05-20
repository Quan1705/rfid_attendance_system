const express = require('express');
const mysql = require('mysql');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const path = require('path');


const app = express();
const port = 8080;


// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json()); // Để xử lý JSON từ yêu cầu POST
app.use(express.static(path.join(__dirname, 'public')));


// Kết nối tới cơ sở dữ liệu MySQL rfid_system
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',          // Tên người dùng MySQL, mặc định là 'root' trên XAMPP
    password: '',           // Để trống nếu không có mật khẩu
    database: 'rfid_system' // Đảm bảo cơ sở dữ liệu là `rfid_system`
});


// Kiểm tra kết nối đến cơ sở dữ liệu
db.connect((err) => {
    if (err) {
        console.error('Không thể kết nối đến cơ sở dữ liệu:', err);
        return;
    }
    console.log('Kết nối đến cơ sở dữ liệu thành công');
});

// Route cho trang chính (index)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


// Route cho trang đăng ký tài khoản
app.get('/create_account', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'create_account.html'));
});


// Route cho các trang attend, users, manage_users, user_log, attendance_history, room
app.get('/attend', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'attend.html'));
});


app.get('/users', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'users.html'));
});


app.get('/manage_users', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'manage_users.html'));
});


app.get('/user_log', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'user_log.html'));
});


app.get('/attendance_history', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'attendance_history.html'));
});


app.get('/room', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'room.html'));
});


// Thêm Route cho trang apply_card
app.get('/apply_card', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'apply_card.html'));
});


// Route xử lý đăng ký tài khoản mới
app.post('/register', async (req, res) => {
    const { name, email, password } = req.body;


    try {
        // Mã hóa mật khẩu
        const hashedPassword = await bcrypt.hash(password, 10);


        const sql = `INSERT INTO admin (name, email, password) VALUES (?, ?, ?)`;
        db.query(sql, [name, email, hashedPassword], (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ success: false, message: 'Error saving account' });
            }
            res.json({ success: true, message: 'Account created successfully!' });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error processing request' });
    }
});


// Route xử lý đăng nhập
app.post('/login', (req, res) => {
    const { email, password } = req.body;


    const sql = `SELECT * FROM admin WHERE email = ?`;
    db.query(sql, [email], async (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ success: false, message: 'Error accessing database' });
        }


        if (result.length === 0) {
            return res.status(400).json({ success: false, message: 'Invalid email or password' });
        }


        const user = result[0];


        // Kiểm tra mật khẩu
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Invalid email or password' });
        }


        // Nếu đúng, trả về thành công
        res.json({ success: true, message: 'Login successful' });
    });
});
app.post('/save_user', (req, res) => {
    const { uid, name, birthday, gender, id_card, number_of_rooms, phone_number, registration_date } = req.body;


    // Kiểm tra UID không giới hạn định dạng, nhưng không được để trống
    if (!uid || typeof uid !== 'string') {
        return res.json({ success: false, message: 'Invalid UID format. UID must be a non-empty string.' });
    }


    // Kiểm tra độ tuổi của người dùng (>=18)
    const today = new Date();
    const birthDate = new Date(birthday);
    const age = today.getFullYear() - birthDate.getFullYear();
    const month = today.getMonth() - birthDate.getMonth();
    const day = today.getDate() - birthDate.getDate();


    if (age < 18 || (age === 18 && (month < 0 || (month === 0 && day < 0)))) {
        return res.json({ success: false, message: "User is under 18 years old" });
    }


    const checkSql = `SELECT * FROM users WHERE uid = ? OR id_card = ? OR phone_number = ?`;
    db.query(checkSql, [uid, id_card, phone_number], (err, results) => {
        if (err) {
            console.error('Error checking for duplicates:', err);
            return res.json({ success: false, message: 'Database error' });
        }


        if (results.length > 0) {
            if (results.some(result => result.uid === uid)) {
                return res.json({ success: false, message: `${uid} has existed` });
            }
            if (results.some(result => result.id_card === id_card)) {
                return res.json({ success: false, message: `${id_card} has existed` });
            }
            if (results.some(result => result.phone_number === phone_number)) {
                return res.json({ success: false, message: `${phone_number} has existed` });
            }
        }


        // Nếu không có trùng khớp, tiến hành lưu người dùng mới, bao gồm cả registration_date
        const insertSql = `INSERT INTO users (uid, name, birthday, gender, id_card, number_of_rooms, phone_number, registration_date)
                           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;


        db.query(insertSql, [uid, name, birthday, gender, id_card, number_of_rooms, phone_number, registration_date], (err, result) => {
            if (err) {
                console.error('Error saving user:', err);
                return res.json({ success: false, message: 'Failed to add user' });
            }
            res.json({ success: true, message: 'User added successfully' });
        });
    });
});


// Route lấy thông tin người dùng từ cơ sở dữ liệu và trả về JSON trang users
app.get('/get_users', (req, res) => {
    const sql = 'SELECT id_card, name, birthday, gender, number_of_rooms, registration_date FROM users';
   
    db.query(sql, (err, results) => {
        if (err) {
            console.error('Error fetching users:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }
       
        // Trả về dữ liệu dưới dạng JSON
        res.json({ success: true, users: results });
    });
});
// Route để lấy thông tin người dùng từ cơ sở dữ liệu về bản users lits ở manage users
app.get('/get_users', (req, res) => {
    const sql = 'SELECT id_card, name, number_of_rooms, registration_date FROM users';  // Truy vấn lấy dữ liệu


    db.query(sql, (err, results) => {
        if (err) {
            console.error('Lỗi khi lấy dữ liệu người dùng:', err);
            return res.status(500).json({ success: false, message: 'Lỗi cơ sở dữ liệu' });
        }


        // Trả về dữ liệu dưới dạng JSON
        res.json({ success: true, users: results });
    });
});
app.get('/get_user_details/:id_card', (req, res) => {
    const { id_card } = req.params;
    const sql = 'SELECT id_card, name, gender, DATE_FORMAT(birthday, "%Y-%m-%d") AS birthday, DATE_FORMAT(registration_date, "%Y-%m-%d") AS registration_date, number_of_rooms, phone_number, uid FROM users WHERE id_card = ?';


    db.query(sql, [id_card], (err, result) => {
        if (err) {
            console.error('Error fetching user details:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }


        if (result.length > 0) {
            const user = result[0];  // Lấy thông tin người dùng đầu tiên trong kết quả
            res.json({ success: true, user });  // Trả về thông tin người dùng
        } else {
            res.json({ success: false, message: 'User not found' });
        }
    });
});
// Hiển thị thông tin của người dùng ở trang user sang trang manage
app.get('/get_user_details/:id_card', (req, res) => {
    const { id_card } = req.params;
    const sql = 'SELECT id_card, name, gender, DATE_FORMAT(birthday, "%Y-%m-%d") AS birthday, DATE_FORMAT(registration_date, "%Y-%m-%d") AS registration_date, number_of_rooms, phone_number, uid FROM users WHERE id_card = ?';


    db.query(sql, [id_card], (err, result) => {
        if (err) {
            console.error('Error fetching user details:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }


        if (result.length > 0) {
            res.json({ success: true, user: result[0] });
        } else {
            res.json({ success: false, message: 'User not found' });
        }
    });
});


// API lấy danh sách các phòng và số lượng thành viên
app.get('/get_rooms', (req, res) => {
    const sql = `
        SELECT number_of_rooms AS room_id, COUNT(id_card) AS headcount
        FROM users
        GROUP BY number_of_rooms
    `;
   
    db.query(sql, (err, results) => {
        if (err) {
            console.error('Error fetching room data:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }
       
        res.json({ success: true, rooms: results });
    });
});


// API lấy thông tin chi tiết của một phòng cụ thể
app.get('/get_room_info/:number_of_rooms', (req, res) => {
    const { number_of_rooms } = req.params;
   
    const sql = `
        SELECT name, id_card
        FROM users
        WHERE number_of_rooms = ?
    `;
   
    db.query(sql, [number_of_rooms], (err, results) => {
        if (err) {
            console.error('Error fetching room info:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }
       
        // Trả về dữ liệu danh sách thành viên với name và id_card
        res.json({ success: true, members: results });
    });
});


app.get('/update', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'update.html'));
});
// Route kiểm tra trùng lặp số điện thoại
app.post('/check_phone_duplicate', (req, res) => {
    const { id_card, phone_number } = req.body;


    const sql = `SELECT id_card FROM users WHERE phone_number = ? AND id_card != ?`;
    db.query(sql, [phone_number, id_card], (err, results) => {
        if (err) {
            console.error('Lỗi khi kiểm tra trùng lặp số điện thoại:', err);
            return res.status(500).json({ success: false, message: 'Lỗi cơ sở dữ liệu' });
        }


        // Nếu có kết quả trả về, tức là có số điện thoại trùng
        if (results.length > 0) {
            res.json({ isDuplicate: true });
        } else {
            res.json({ isDuplicate: false });
        }
    });
});


// Route cập nhật người dùng
app.post('/update_user', (req, res) => {
    const { id_card, name, birthday, gender, registration_date, id_room, phone_number } = req.body;


    if (!/^[0-9]{3}$/.test(id_room)) {
        return res.json({ success: false, message: "ID Room phải là 3 chữ số" });
    }


    if (!/^[0-9]{10}$/.test(phone_number)) {
        return res.json({ success: false, message: "Số điện thoại phải là 10 chữ số" });
    }


    const sql = `UPDATE users SET name = ?, birthday = ?, gender = ?, registration_date = ?, number_of_rooms = ?, phone_number = ? WHERE id_card = ?`;
    db.query(sql, [name, birthday, gender, registration_date, id_room, phone_number, id_card], (err, result) => {
        if (err) {
            console.error('Lỗi khi cập nhật người dùng:', err);
            return res.status(500).json({ success: false, message: 'Cập nhật thất bại' });
        }
        res.json({ success: true, message: 'Cập nhật thành công' });
    });
});
// Route để xóa người dùng
// Route để xóa người dùng
app.delete('/delete_user/:id_card', (req, res) => {
    const { id_card } = req.params;

    if (!id_card) {
        return res.status(400).json({ success: false, message: 'Invalid ID card' });
    }

    // Xóa dữ liệu người dùng trong bảng attendance trước
    const deleteAttendanceQuery = 'DELETE FROM attendance WHERE id_card = ?';
    db.query(deleteAttendanceQuery, [id_card], (err) => {
        if (err) {
            console.error('Error deleting attendance records:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        // Xóa người dùng trong bảng users
        const deleteUserQuery = 'DELETE FROM users WHERE id_card = ?';
        db.query(deleteUserQuery, [id_card], (err, result) => {
            if (err) {
                console.error('Error deleting user:', err);
                return res.status(500).json({ success: false, message: 'Database error' });
            }

            if (result.affectedRows > 0) {
                res.json({ success: true, message: 'User deleted successfully!' });
            } else {
                res.json({ success: false, message: 'User not found' });
            }
        });
    });
});

// Route xử lý trạng thái vào ra
let lastScannedUID = null; // Biến lưu UID gần nhất đã xử lý
let lastScanTimestamp = null; // Lưu timestamp của UID gần nhất

// Route xử lý trạng thái vào ra
app.post('/attend', (req, res) => {
    const { uid } = req.body;

    if (!uid) {
        return res.status(400).json({ success: false, message: 'Invalid UID' });
    }

    // Lấy thông tin người dùng từ bảng users
    const userQuery = `SELECT user_id, id_card, name, gender FROM users WHERE uid = ?`;
    db.query(userQuery, [uid], (err, userResult) => {
        if (err || userResult.length === 0) {
            return res.json({ success: false, message: 'UID not registered' });
        }

        const user = userResult[0];

        // Kiểm tra trạng thái gần nhất trong bảng attendance
        const attendanceQuery = `
            SELECT status, timestamp FROM attendance
            WHERE user_id = ?
            ORDER BY timestamp DESC LIMIT 1
        `;
        db.query(attendanceQuery, [user.user_id], (err, attendanceResult) => {
            if (err) {
                console.error('Error fetching attendance status:', err);
                return res.status(500).json({ success: false, message: 'Database error' });
            }

            // Xác định trạng thái mới
            const currentStatus =
                attendanceResult.length > 0 && attendanceResult[0].status === 'in' ? 'out' : 'in';

            const timestamp = new Date();
            const insertQuery = `
                INSERT INTO attendance (user_id, uid, id_card, name, gender, status, timestamp)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `;
            db.query(
                insertQuery,
                [user.user_id, uid, user.id_card, user.name, user.gender, currentStatus, timestamp],
                (err) => {
                    if (err) {
                        console.error('Error inserting attendance record:', err);
                        return res.status(500).json({ success: false, message: 'Database error' });
                    }

                    // Trả về trạng thái mới và thời gian từ cơ sở dữ liệu
                    res.json({
                        success: true,
                        status: currentStatus,
                        time: attendanceResult.length > 0 ? attendanceResult[0].timestamp : timestamp,
                        message: `Attendance recorded as ${currentStatus}`,
                    });
                }
            );
        });
    });
});

let latestUID = null; // Biến lưu UID mới nhất

app.post('/update_uid', (req, res) => {
    const { uid } = req.body;
    if (!uid) {
        return res.status(400).json({ success: false, message: 'Invalid UID' });
    }
    console.log(`Received UID: ${uid}`);
    latestUID = uid;
    res.json({ success: true, message: 'UID received successfully' });
});

app.get('/get_latest_uid', (req, res) => {
    res.json({ success: true, uid: latestUID || 'No UID yet!' }); // Trả về UID hoặc thông báo mặc định
});
// API để reset UID khi reload
app.post('/reset_uid', (req, res) => {
    latestUID = null; // Đặt lại UID về null
    res.json({ success: true, message: 'UID has been reset' });
});

//----------------------- 25/11/2024---------------------------------------
app.get('/api/student_list', (req, res) => {
    const sql = 'SELECT name, id_card AS id, uid FROM users'; // Bao gồm UID
    db.query(sql, (err, results) => {
        if (err) {
            console.error('Error fetching student list:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }
        res.json({ success: true, students: results });
    });
});

app.get('/api/attendance_his/:id_card', (req, res) => {
    const { id_card } = req.params;

    const sql = `
        SELECT 
            DATE_FORMAT(timestamp, '%Y-%m-%d') AS day, 
            DATE_FORMAT(timestamp, '%H:%i:%s') AS time, 
            status,
            ROW_NUMBER() OVER (PARTITION BY DATE(timestamp) ORDER BY timestamp DESC) AS count
        FROM attendance
        WHERE id_card = ?
        ORDER BY timestamp DESC
    `;

    db.query(sql, [id_card], (err, results) => {
        if (err) {
            console.error('Error fetching attendance history:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        // Điều chỉnh giá trị count từ lớn đến nhỏ cho tất cả các ngày
        const adjustedResults = results.map((record, index, array) => {
            const sameDayRecords = array.filter(r => r.day === record.day);
            const maxCount = sameDayRecords.length;
            record.count = maxCount - record.count + 1; // Đảo giá trị count trong ngày
            return record;
        });

        res.json({ success: true, history: adjustedResults });
    });
});
// --------------------------26/11/2024----------------------------------^
app.get('/api/attendance_history', (req, res) => {
    const sql = `
        SELECT 
            name, 
            uid, 
            id_card, 
            status, 
            DATE_FORMAT(timestamp, '%Y-%m-%d') AS day, 
            DATE_FORMAT(timestamp, '%H:%i:%s') AS time
        FROM attendance
        ORDER BY timestamp DESC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Error fetching attendance history:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        // Thêm count (thứ tự giảm dần) vào kết quả
        results.forEach((record, index) => {
            record.count = results.length - index; // Count giảm dần
        });

        res.json({ success: true, history: results });
    });
});

//-----------------------------------------------------------------------

// Lấy API từ trang attend gửi qua trang manager
app.get('/get_user_details/:id_card', (req, res) => {
    const { id_card } = req.params;
    const sql = `
        SELECT id_card, name, gender,
               DATE_FORMAT(birthday, "%Y-%m-%d") AS birthday,
               DATE_FORMAT(registration_date, "%Y-%m-%d") AS registration_date,
               number_of_rooms, phone_number, uid
        FROM users
        WHERE id_card = ?
    `;


    db.query(sql, [id_card], (err, result) => {
        if (err) {
            console.error('Error fetching user details:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }


        if (result.length > 0) {
            res.json({ success: true, user: result[0] });
        } else {
            res.json({ success: false, message: 'User not found' });
        }
    });
});

const relayUrl = 'http://192.168.1.13:8080/activate_relay';  // Địa chỉ ESP32 để kích hoạt relay

// Route kiểm tra UID và gửi tín hiệu điều khiển relay nếu UID tồn tại - Step7
app.get('/check_uid/:uid', (req, res) => {
    const { uid } = req.params;

    const sql = 'SELECT * FROM users WHERE uid = ?';
    db.query(sql, [uid], (err, results) => {
        if (err) {
            console.error('Lỗi khi truy vấn UID:', err);
            return res.status(500).json({ success: false, message: 'Lỗi cơ sở dữ liệu' });
        }

        if (results.length > 0) {
            // Nếu UID tồn tại, gửi tín hiệu tới ESP32 để kích hoạt relay
            fetch(relayUrl, { method: 'POST' })
                .then(() => {
                    console.log('Relay đã được kích hoạt trên ESP32');
                })
                .catch((error) => {
                    console.error('Lỗi khi kích hoạt relay:', error);
                });

            // Trả về thông tin người dùng
            res.json({ success: true, user: results[0] });
        } else {
            res.json({ success: false, message: 'UID chưa được đăng ký' });
        }
    });
});

// API nhận UID từ ESP32
app.post('/update_uid', (req, res) => {
    const { uid } = req.body;
    if (!uid) {
        return res.status(400).json({ success: false, message: 'Invalid UID' });
    }
    console.log(`Received UID: ${uid}`);
    latestUID = uid;
    res.json({ success: true, message: 'UID received successfully' });
});


const os = require('os'); // Import module os để lấy thông tin mạng


// Hàm lấy địa chỉ IP cục bộ
function getLocalIPAddress() {
    const networkInterfaces = os.networkInterfaces();
    for (const interfaceName in networkInterfaces) {
        const interfaces = networkInterfaces[interfaceName];
        for (const iface of interfaces) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address; // Trả về địa chỉ IPv4 cục bộ
            }
        }
    }
    return '127.0.0.1'; // Trả về localhost nếu không tìm thấy IP nào khác
}

// Cấu hình cổng và khởi chạy server
app.get('/ping', (req, res) => {
    res.status(200).send('Server is active');
});

// Cổng mặc định HTTP
const server = app.listen(port, '0.0.0.0', () => {
    console.log(`Server running at http://192.168.1.13:${port}`);
});

// Tăng thời gian chờ lên 5 phút (300 giây)
server.timeout = 300000;