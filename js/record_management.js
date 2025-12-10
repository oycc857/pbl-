// js/record_management.js
// 依赖：../js/storage.js, ../js/auth.js

// ------------------------------------
// 刷新借阅记录列表 (Read)
// ------------------------------------
function renderRecordList() {
    const records = recordStorage.getAll();
    const users = userStorage.getAll();
    const books = bookStorage.getAll();

    // 建立映射表 (提升查询效率)
    const userMap = users.reduce((map, u) => { map[u.id] = u.username; return map; }, {});
    const bookMap = books.reduce((map, b) => { map[b.id] = b.title; return map; }, {});

    const recordListBody = document.getElementById('recordList');
    recordListBody.innerHTML = ''; 

    // 按创建日期倒序排列
    records.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    records.forEach(record => {
        const row = recordListBody.insertRow();
        
        row.insertCell().textContent = userMap[record.userId] || '未知用户';
        row.insertCell().textContent = bookMap[record.bookId] || '未知图书';
        row.insertCell().textContent = new Date(record.borrowDate).toLocaleDateString();
        // 借阅日期加 30 天作为应还日期
        const dueDate = new Date(record.borrowDate);
        dueDate.setDate(dueDate.getDate() + 30);
        row.insertCell().textContent = dueDate.toLocaleDateString();

        const statusCell = row.insertCell();
        const statusText = record.isReturned ? 
            `已归还 (${new Date(record.returnDate).toLocaleDateString()})` : 
            '借阅中';
        statusCell.textContent = statusText;
        statusCell.style.color = record.isReturned ? 'green' : (new Date() > dueDate ? 'red' : 'orange');

        const actionCell = row.insertCell();
        
        if (!record.isReturned) {
            // 归还确认按钮 (Update)
            const returnBtn = document.createElement('button');
            returnBtn.textContent = '确认归还';
            returnBtn.classList.add('btn-small', 'btn-primary');
            returnBtn.onclick = () => confirmReturn(record.id, record.bookId); 
            actionCell.appendChild(returnBtn);
        } else {
             // 删除记录按钮 (Delete)
            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = '删除记录';
            deleteBtn.classList.add('btn-small', 'btn-danger');
            deleteBtn.onclick = () => deleteRecord(record.id);
            actionCell.appendChild(deleteBtn);
        }
    });
}

/**
 * 管理员确认归还操作 (Update)
 */
function confirmReturn(recordId, bookId) {
    if (confirm('确认该图书已经归还了吗？')) {
        // 1. 更新借阅记录状态
        const recordUpdated = recordStorage.update(recordId, {
            isReturned: true,
            returnDate: new Date().toISOString()
        });
        
        if (recordUpdated) {
            // 2. 增加图书库存
            const book = bookStorage.getAll().find(b => b.id === bookId);
            if (book) {
                bookStorage.update(bookId, { stock: book.stock + 1 });
            }
            alert('归还确认成功！库存已更新。');
            renderRecordList();
        } else {
            alert('操作失败，未找到记录。');
        }
    }
}

/**
 * 管理员删除记录 (Delete) - 通常用于清除历史记录
 */
function deleteRecord(id) {
    if (confirm('确定要删除这条借阅历史记录吗？')) {
        recordStorage.delete(id);
        alert('记录删除成功！');
        renderRecordList();
    }
}

// 页面加载完成时执行
window.addEventListener('DOMContentLoaded', renderRecordList);