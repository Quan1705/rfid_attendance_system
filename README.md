# RFID Attendance System

Hệ thống quản lý điểm danh bằng thẻ RFID - một ứng dụng web toàn diện để theo dõi và quản lý sự có mặt của nhân viên hoặc học sinh.

## 🎯 Tính năng chính

- **Quản lý tài khoản**: Tạo, cập nhật và xóa tài khoản người dùng
- **Xác thực an toàn**: Đăng nhập với mã hóa bcrypt
- **Điểm danh RFID**: Ghi nhận thời gian vào/ra bằng thẻ RFID
- **Lịch sử điểm danh**: Xem chi tiết các lần điểm danh
- **Quản lý người dùng**: Quản trị viên có thể quản lý danh sách người dùng
- **Xuất báo cáo**: Hỗ trợ xuất dữ liệu ra file Excel
- **Quản lý phòng**: Quản lý các phòng/khu vực khác nhau
- **Đặt lại mật khẩu**: Tính năng khôi phục mật khẩu qua email

## 📋 Yêu cầu hệ thống

### Phần mềm

- **Node.js**: Phiên bản 12 trở lên
- **MySQL**: Phiên bản 5.7 trở lên
- **npm**: Trình quản lý gói Node.js

### Phần cứng

- **ESP32**: Bộ vi điều khiển WiFi/Bluetooth
- **RFID Module RC522**: Đầu đọc thẻ RFID (13.56MHz)
- **Thẻ RFID/NFC**: Thẻ chứa UID duy nhất
- **USB Cable**: Cáp micro USB để lập trình ESP32
- **Điện nguồn**: 5V DC cho các module

## 🔌 Kết nối phần cứng

### Sơ đồ kết nối RFID RC522 với ESP32

```
RC522 RFID Module → ESP32
─────────────────────────
VCC (3.3V)       → 3V3
GND              → GND
MISO             → GPIO 19 (MISO)
MOSI             → GPIO 23 (MOSI)
SCK              → GPIO 18 (CLK)
SDA (CS)         → GPIO 5 (CS)
IRQ              → GPIO 17 (tùy chọn)
```

### Sơ đồ kết nối chi tiết

**ESP32 Pinout:**
| Chân ESP32 | Chân RC522 | Chức năng |
|-----------|-----------|----------|
| 3V3 | VCC | Cấp nguồn +3.3V |
| GND | GND | Đất chung |
| GPIO 23 | MOSI | Master Out, Slave In |
| GPIO 19 | MISO | Master In, Slave Out |
| GPIO 18 | SCK | Serial Clock |
| GPIO 5 | SDA | Chip Select |
| GPIO 17 | IRQ | Ngắt (tùy chọn) |

### Yêu cầu thư viện Arduino

Cài đặt các thư viện sau trong Arduino IDE:

1. **Thư viện MFRC522**
   - Tìm kiếm: `MFRC522` của GitHub miguelbalboa
   - Hoặc cài qua Library Manager

2. **Thư viện WiFi (có sẵn trong ESP32 core)**
   - `WiFi.h` - Kết nối WiFi

3. **Thư viện HTTP Client**
   - `HTTPClient.h` - Gửi request tới server

### Code mẫu Arduino (ESP32)

Tạo file `rfid_attendance_esp32.ino`:

```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>

// Cấu hình RFID
#define SS_PIN 5
#define RST_PIN 22
MFRC522 rfid(SS_PIN, RST_PIN);

// Cấu hình WiFi
const char* ssid = "YOUR_SSID";
const char* password = "YOUR_PASSWORD";
const char* serverUrl = "http://your_server_ip:8080/api/attendance";

void setup() {
  Serial.begin(115200);
  delay(1000);

  // Khởi tạo RFID
  SPI.begin();
  rfid.PCD_Init();
  Serial.println("RFID Reader initialized");

  // Kết nối WiFi
  connectToWiFi();
}

void loop() {
  // Kiểm tra thẻ RFID
  if (rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {
    String uid = getUID();
    Serial.print("UID: ");
    Serial.println(uid);
    
    // Gửi dữ liệu tới server
    sendToServer(uid);
    
    rfid.PICC_HaltA();
    delay(2000);
  }
}

String getUID() {
  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) {
      uid += "0";
    }
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  return uid;
}

void connectToWiFi() {
  WiFi.begin(ssid, password);
  int attempts = 0;
  
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nWiFi connected");
    Serial.println(WiFi.localIP());
  }
}

void sendToServer(String uid) {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");
    
    String payload = "{\"rfid_uid\":\"" + uid + "\"}";
    int httpResponseCode = http.POST(payload);
    
    if (httpResponseCode > 0) {
      String response = http.getString();
      Serial.println("Response: " + response);
    } else {
      Serial.println("Error on sending request");
    }
    
    http.end();
  }
}
```

### Hướng dẫn cấu hình ESP32

1. **Tải Arduino IDE**: https://www.arduino.cc/en/software

2. **Cài đặt ESP32 Board**:
   - Vào File → Preferences
   - Thêm vào "Additional Boards Manager URLs": 
     ```
     https://dl.espressif.com/dl/package_esp32_index.json
     ```
   - Vào Tools → Board Manager
   - Tìm "ESP32" và cài đặt

3. **Chọn Board**:
   - Tools → Board → ESP32 Wrover Module (hoặc tương tự)
   - Tools → Port → Chọn cổng COM

4. **Cài đặt Thư viện**:
   - Sketch → Include Library → Manage Libraries
   - Tìm "MFRC522" và cài đặt

5. **Tải Code**:
   - Copy code mẫu ở trên
   - Thay đổi `ssid`, `password`, và `serverUrl`
   - Nhấn Upload

## 🔧 Cài đặt

### 1. Clone hoặc tải dự án

```bash
cd rfid_attendance_system
```

### 2. Cài đặt các gói phụ thuộc

```bash
npm install
```

### 3. Cấu hình cơ sở dữ liệu

Tạo cơ sở dữ liệu MySQL tên là `rfid_system`:

```sql
CREATE DATABASE rfid_system;
```

Cập nhật thông tin kết nối trong file `app.js`:

```javascript
const db = mysql.createConnection({
    host: 'localhost',      // Địa chỉ máy chủ MySQL
    user: 'root',           // Tên người dùng
    password: '',           // Mật khẩu
    database: 'rfid_system' // Tên cơ sở dữ liệu
});
```

### 4. Khởi chạy ứng dụng

```bash
node app.js
```

Ứng dụng sẽ chạy trên `http://localhost:8080`

## 📁 Cấu trúc thư mục

```
rfid_attendance_system/
├── app.js                 # File chính của ứng dụng
├── package.json          # Cấu hình npm
├── README.md             # File hướng dẫn này
├── models/
│   └── db.js             # Cấu hình kết nối cơ sở dữ liệu
├── routes/
│   ├── attendance.js     # API cho quản lý điểm danh
│   └── users.js          # API cho quản lý người dùng
└── public/               # Frontend
    ├── index.html        # Trang chủ
    ├── login.html        # Trang đăng nhập
    ├── create_account.html      # Tạo tài khoản mới
    ├── attend.html       # Ghi nhận điểm danh
    ├── attendance_history.html  # Xem lịch sử
    ├── users.html        # Danh sách người dùng
    ├── manage_users.html # Quản lý người dùng
    ├── user_log.html     # Log hoạt động người dùng
    ├── room.html         # Quản lý phòng
    ├── apply_card.html   # Đăng ký thẻ RFID
    ├── reset_password.html      # Đặt lại mật khẩu
    ├── update.html       # Cập nhật thông tin
    ├── script.js         # JavaScript chung
    ├── css/
    │   └── style.css     # Stylesheet chính
    ├── js/
    │   ├── login.js      # Logic đăng nhập
    │   ├── manage_users.js       # Logic quản lý người dùng
    │   └── user_log.js   # Logic log người dùng
    ├── icons/            # Các icon
    └── images/           # Các hình ảnh
```

## 🚀 Cách sử dụng

### Lần đầu tiên

1. Mở trình duyệt và truy cập `http://localhost:8080`
2. Nhấp vào "Tạo tài khoản" để tạo tài khoản quản trị viên
3. Đăng nhập bằng thông tin vừa tạo

### Các chức năng chính

- **Điểm danh**: Nhấn quét thẻ RFID để ghi nhận
- **Xem lịch sử**: Truy cập phần "Lịch sử điểm danh"
- **Quản lý người dùng**: Thêm, sửa hoặc xóa người dùng
- **Xuất báo cáo**: Xuất dữ liệu ra file Excel

## 📦 Gói phụ thuộc

- **express**: Framework web
- **mysql**: Driver MySQL cho Node.js
- **bcrypt**: Mã hóa mật khẩu an toàn
- **body-parser**: Phân tích dữ liệu yêu cầu
- **nodemailer**: Gửi email
- **exceljs**: Xuất dữ liệu Excel

## ⚙️ Biến môi trường (Tùy chọn)

Bạn có thể tạo file `.env` để cấu hình:

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=rfid_system
PORT=8080
```

## 🔐 Bảo mật

- Tất cả mật khẩu được mã hóa với bcrypt
- Hỗ trợ đặt lại mật khẩu qua email
- Kiểm tra quyền truy cập cho các chức năng nhạy cảm

## 🐛 Xử lý lỗi thường gặp

### Lỗi RFID Module

| Lỗi | Nguyên nhân | Giải pháp |
|-----|-----------|---------|
| "RFID not detected" | Module không được khởi tạo | Kiểm tra kết nối SPI (MOSI, MISO, CLK) |
| "Read timeout" | Thẻ quá xa đầu đọc | Di chuyển thẻ gần hơn (2-3cm từ module) |
| "Invalid UID" | Dữ liệu UID bị lỗi | Kiểm tra kết nối dây |

### Lỗi Kết nối WiFi ESP32

- **"Connection refused"**: Server không chạy, kiểm tra cổng 8080
- **"No route to host"**: Kiểm tra IP address của server
- **"Connection timeout"**: Kiểm tra SSID và mật khẩu WiFi

### Lỗi kết nối cơ sở dữ liệu

- Kiểm tra MySQL có đang chạy
- Xác minh thông tin đăng nhập trong `app.js`
- Đảm bảo cơ sở dữ liệu `rfid_system` đã được tạo

### Lỗi cổng đang sử dụng

Thay đổi cổng trong `app.js`:

```javascript
const port = 3000; // Hoặc cổng khác
```

## 📡 API Endpoints

### Gửi dữ liệu điểm danh (từ ESP32)

**POST** `/api/attendance`

```json
{
  "rfid_uid": "A1B2C3D4E5F6",
  "device_id": "esp32_room_01"
}
```

**Phản hồi thành công (200)**:
```json
{
  "success": true,
  "message": "Attendance recorded",
  "user": {
    "id": 1,
    "name": "Nguyễn Văn A",
    "room": "Phòng 101"
  }
}
```

## 🧪 Kiểm tra kết nối

### Kiểm tra Module RFID

```cpp
// Thêm vào trong setup() của Arduino
void testRFID() {
  if (!rfid.PCD_PerformSelfTest()) {
    Serial.println("RFID self-test failed!");
  } else {
    Serial.println("RFID initialized successfully!");
  }
}
```

### Kiểm tra WiFi ESP32

```cpp
void testWiFi() {
  Serial.print("WiFi Status: ");
  Serial.println(WiFi.status() == WL_CONNECTED ? "Connected" : "Disconnected");
  Serial.print("IP Address: ");
  Serial.println(WiFi.localIP());
  Serial.print("Signal Strength: ");
  Serial.print(WiFi.RSSI());
  Serial.println(" dBm");
}
```

### Kiểm tra Server Node.js

Mở Terminal và gõ:

```bash
curl http://localhost:8080
```

Nếu bạn thấy HTML của index.html, server đang hoạt động.

## 💡 Mẹo tối ưu hóa

### Cấu hình đa phòng (Multiple Rooms)

Nếu bạn muốn sử dụng nhiều ESP32 cho các phòng khác nhau:

1. **Đặt device_id duy nhất cho mỗi ESP32**:

```cpp
const char* deviceId = "esp32_room_01"; // Thay đổi cho mỗi phòng
```

2. **Cấu hình lưu trữ (EEPROM)**:

```cpp
#include <EEPROM.h>

void saveDeviceID(String id) {
  EEPROM.begin(512);
  EEPROM.putString(0, id);
  EEPROM.commit();
}

String getDeviceID() {
  EEPROM.begin(512);
  return EEPROM.getString(0);
}
```

### Cải thiện hiệu suất

- **Giảm độ trễ**: Điều chỉnh `delay(2000)` nếu cần xử lý thẻ nhanh hơn
- **Tiết kiệm điện**: Sử dụng deep sleep khi không sử dụng
- **Buffer dữ liệu**: Lưu trữ local khi mất kết nối WiFi

### Bảo mật dữ liệu RFID

- Không lưu UID trực tiếp, sử dụng token
- Mã hóa dữ liệu truyền đi
- Sử dụng HTTPS thay vì HTTP

## 🔋 Tiêu thụ điện năng

| Thành phần | Dòng điện | Ghi chú |
|-----------|----------|---------|
| ESP32 | 80-160mA | Khi hoạt động WiFi |
| RC522 | 13-26mA | Khi quét |
| LED chỉ thị | 10-20mA | Tùy thêm |
| **Tổng cộng** | **~150-200mA** | Nguồn 5V DC |

## 📚 Tài liệu tham khảo

### Liên kết hữu ích

- **ESP32 Documentation**: https://docs.espressif.com/
- **RC522 Library**: https://github.com/miguelbalboa/rfid
- **Arduino IDE**: https://www.arduino.cc/
- **MySQL Documentation**: https://dev.mysql.com/doc/
- **Express.js Guide**: https://expressjs.com/

### Video hướng dẫn

- Cài đặt Arduino IDE và ESP32 core
- Kết nối RFID RC522 với ESP32
- Xây dựng hệ thống điểm danh

## 🚨 Ghi chú quan trọng

⚠️ **Trước khi triển khai**:
- Kiểm tra tất cả kết nối dây cắm
- Xác minh cấp điện cho module RFID
- Kiểm tra firewall cho cổng 8080
- Backup cơ sở dữ liệu định kỳ
- Sử dụng HTTPS trong môi trường production
- Bảo vệ SSID và password WiFi

## 📞 Hỗ trợ và Liên hệ

Nếu gặp vấn đề, vui lòng kiểm tra:

1. **Kết nối phần cứng**: Kiểm tra tất cả dây cắm
2. **Cấu hình cơ sở dữ liệu**: Xác minh MySQL đang chạy
3. **Kết nối mạng**: Ping server để kiểm tra
4. **Phiên bản Node.js**: Đảm bảo >= 12.0
5. **Nhật ký lỗi**: Kiểm tra console.log trong Terminal

### Xem nhật ký

```bash
# Xem nhật ký từ Terminal khi chạy node
node app.js

# Hoặc dùng nodemon để auto-restart
npm install -g nodemon
nodemon app.js
```

## 📝 License

ISC

---

**Phiên bản**: 1.0.0  
**Cập nhật lần cuối**: May 2026  
**Tác giả**: RFID Attendance System Team

⭐ Nếu thích dự án này, vui lòng star trên GitHub!
