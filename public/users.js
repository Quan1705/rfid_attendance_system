// Lấy danh sách người dùng và hiển thị
fetch('/api/users')
    .then(response => response.json())
    .then(users => {
        const userTable = document.getElementById('userTable').getElementsByTagName('tbody')[0];
        users.forEach(user => {
            const row = userTable.insertRow();
            row.insertCell(0).textContent = user.name;
            row.insertCell(1).textContent = user.rfid;
            const actionsCell = row.insertCell(2);
            actionsCell.innerHTML = `
                <button onclick="editUser(${user.id}, '${user.name}', '${user.rfid}')">Edit</button>
                <button onclick="deleteUser(${user.id})">Delete</button>
            `;
        });
    })
    .catch(error => console.error('Error:', error));

// Mở form thêm/sửa người dùng
function openAddUserForm() {
    document.getElementById('formTitle').textContent = 'Add New User';
    document.getElementById('userName').value = '';
    document.getElementById('userRFID').value = '';
    document.getElementById('userForm').style.display = 'block';
}

// Đóng form
function closeUserForm() {
    document.getElementById('userForm').style.display = 'none';
}

// Hàm lưu người dùng mới
function saveUser() {
    const name = document.getElementById('userName').value;
    const rfid = document.getElementById('userRFID').value;

    fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, rfid })
    })
    .then(response => response.json())
    .then(data => {
        alert(data.message);
        location.reload();  // Tải lại trang sau khi lưu
    });
}

// Hàm sửa người dùng
function editUser(id, name, rfid) {
    document.getElementById('formTitle').textContent = 'Edit User';
    document.getElementById('userName').value = name;
    document.getElementById('userRFID').value = rfid;
    document.getElementById('userForm').style.display = 'block';

    // Cập nhật hàm saveUser để cập nhật người dùng hiện có
    saveUser = function() {
        fetch(`/api/users/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: document.getElementById('userName').value, rfid: document.getElementById('userRFID').value })
        })
        .then(response => response.json())
        .then(data => {
            alert(data.message);
            location.reload();  // Tải lại trang sau khi cập nhật
        });
    };
}

// Hàm xóa người dùng
function deleteUser(id) {
    if (confirm('Are you sure you want to delete this user?')) {
        fetch(`/api/users/${id}`, { method: 'DELETE' })
            .then(response => response.json())
            .then(data => {
                alert(data.message);
                location.reload();  // Tải lại trang sau khi xóa
            });
    }
}
