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
                <button onclick="editUser(${user.id})">Edit</button>
                <button onclick="deleteUser(${user.id})">Delete</button>
            `;
        });
    });

function openAddUserForm() {
    // Logic để mở form thêm người dùng mới
}

function editUser(userId) {
    // Logic để chỉnh sửa người dùng
}

function deleteUser(userId) {
    // Logic để xóa người dùng
}
