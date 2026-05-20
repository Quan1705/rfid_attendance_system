fetch('/api/user_log')
    .then(response => response.json())
    .then(data => {
        const logTable = document.getElementById('logTable').getElementsByTagName('tbody')[0];
        data.forEach(log => {
            const row = logTable.insertRow();
            row.insertCell(0).textContent = log.user;
            row.insertCell(1).textContent = log.arrival_time;
            row.insertCell(2).textContent = log.departure_time;
        });
    })
    .catch(error => console.error('Lỗi:', error));

document.getElementById('exportExcel').addEventListener('click', function() {
    // Logic để xuất dữ liệu sang file CSV
    let csv = 'User,Arrival Time,Departure Time\n';
    fetch('/api/user_log')
        .then(response => response.json())
        .then(data => {
            data.forEach(log => {
                csv += `${log.user},${log.arrival_time},${log.departure_time}\n`;
            });
            const blob = new Blob([csv], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'user_log.csv';
            a.click();
            URL.revokeObjectURL(url);
        });
});
``