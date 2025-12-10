// js/user_management.js
// 依赖：../js/storage.js, ../lib/md5.min.js

// ------------------------------------
// 辅助函数：弹窗控制
// ------------------------------------
const userFormPopup = document.getElementById('userFormPopup');
const userForm = document.getElementById('userForm');
const passwordInput = document.getElementById('password');
const passwordHint = document.getElementById('passwordHint');

function showUserForm(user = null) {
    const userIdInput = document.getElementById('userId');
    const usernameInput = document.getElementById('username');
    const emailInput = document.getElementById('email');
    const roleSelect = document.getElementById('role');
    const formTitle = document.getElementById('formTitle');

    userForm.reset(); 
    
    if (user) {
        // 编辑模式 (Update)
        formTitle.textContent = '编辑';
        userIdInput.value = user.id;
        usernameInput.value = user.username;
        emailInput.value = user.email;
        roleSelect.value = user.role;
        passwordInput.required = false; // 编辑时不要求密码
        passwordHint.textContent = '留空则不修改密码';
    } else {
        // 新增模式 (Create)
        formTitle.textContent = '新增';
        userIdInput.value = '';
        passwordInput.required = true; // 新增用户必须设置密码
        passwordHint.textContent = '新用户需要设置初始密码';
    }
    
    userFormPopup.classList.add('show');
}

function hideUserForm() {
    userFormPopup.classList.remove('show');
}

// ------------------------------------
// 数据处理函数
// ------------------------------------

/**
 * 刷新用户列表 (Read)
 */
function renderUserList() {
    const users = userStorage.getAll();
    const currentUser = getCurrentUser();

    const userListBody = document.getElementById('userList');
    userListBody.innerHTML = ''; 

    users.forEach(user => {
        const row = userListBody.insertRow();
        
        row.insertCell().textContent = user.id.slice(0, 3) + '...' + user.id.slice(-6); 
        row.insertCell().textContent = user.username;
        row.insertCell().textContent = user.email || 'N/A';
        row.insertCell().textContent = user.role === 'admin' ? '管理员' : '普通用户';
        row.insertCell().textContent = new Date(user.createdAt).toLocaleDateString();

        const actionCell = row.insertCell();
        
        const editBtn = document.createElement('button');
        editBtn.textContent = '编辑';
        editBtn.classList.add('btn-small', 'btn-info');
        editBtn.onclick = () => showUserForm(user); 

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = '删除';
        deleteBtn.classList.add('btn-small', 'btn-danger');
        deleteBtn.onclick = () => deleteUser(user.id, user.username);
        
        // 核心逻辑：不能删除自己
        if (user.id === currentUser.id) {
             deleteBtn.disabled = true;
             deleteBtn.textContent = '（自己）';
        }

        actionCell.appendChild(editBtn);
        actionCell.appendChild(deleteBtn);
    });
}

/**
 * 删除用户 (Delete)
 */
function deleteUser(id, username) {
    if (confirm(`确定要删除用户：《${username}》吗？该操作不可逆！`)) {
        // 检查用户是否有未归还的图书
        const activeRecords = recordStorage.getAll().filter(r => r.userId === id && !r.isReturned);
        if (activeRecords.length > 0) {
            alert(`删除失败：该用户有 ${activeRecords.length} 本图书未归还，请先处理。`);
            return;
        }

        const success = userStorage.delete(id);
        if (success) {
            alert(`用户 ${username} 删除成功！`);
            renderUserList(); 
        } else {
            alert('删除失败，请检查数据。');
        }
    }
}


// ------------------------------------
// 表单提交事件 (Create & Update)
// ------------------------------------
userForm.addEventListener('submit', function(event) {
    event.preventDefault();

    const userId = document.getElementById('userId').value;
    const username = document.getElementById('username').value;
    const email = document.getElementById('email').value;
    const role = document.getElementById('role').value;
    const newPassword = passwordInput.value;

    let newData = { username, email, role };

    // 只有在修改模式且输入了新密码，或在新增模式时，才处理密码
    if (newPassword) {
        // 进行 MD5 加密
        newData.password = md5(newPassword);
    }
    
    let isSuccess = false;
    
    if (userId) {
        // 编辑模式 (Update)
        isSuccess = userStorage.update(userId, newData);
        if (isSuccess) alert('用户信息更新成功！');
    } else {
        // 新增模式 (Create)
        if (!newPassword) {
            alert('新增用户必须设置初始密码！');
            return;
        }
        
        // 检查用户名重复
        const existingUser = userStorage.getAll().find(u => u.username === username);
        if (existingUser) {
            alert('用户名已存在，新增失败。');
            return;
        }
        
        userStorage.create(newData);
        isSuccess = true;
        alert('用户新增成功！');
    }

    if(isSuccess) {
        hideUserForm();
        renderUserList();
    } else {
        alert('操作失败，请重试！');
    }
});

// 页面加载完成时执行 (Read)
window.addEventListener('DOMContentLoaded', renderUserList);