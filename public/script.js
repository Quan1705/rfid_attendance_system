// Fetch dữ liệu người dùng từ API
fetch('/api/users')
    .then(response => response.json())
    .then(users => {
        const userList = document.getElementById('userList');
        users.forEach(user => {
            const userDiv = document.createElement('div');
            userDiv.textContent = `Tên: ${user.name}, RFID: ${user.rfid}`;
            userList.appendChild(userDiv);
        });
    })
    .catch(error => console.error('Lỗi:', error));
