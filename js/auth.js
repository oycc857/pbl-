// js/auth.js
// 依赖：../js/storage.js, ../lib/md5.min.js

// ------------------------------------
// 权限控制函数
// ------------------------------------

function getCurrentUser() {
    const userStr = sessionStorage.getItem('currentUser');
    return userStr ? JSON.parse(userStr) : null;
}

function checkLogin() {
    const user = getCurrentUser();
    if (!user) {
        alert("请先登录！");
        window.location.href = '../index.html'; // 假设登录页在根目录
        return false;
    }
    return true;
}

function checkAdmin() {
    const user = getCurrentUser();
    
    if (!checkLogin()) return false; // 先检查登录状态

    if (user.role !== 'admin') {
        alert('权限不足，无法访问此页面！');
        window.location.href = '../user/index.html';
        return false;
    }
    return true;
}

function logout() {
    sessionStorage.removeItem('currentUser');
    window.location.href = '../index.html';
}

// ------------------------------------
// 登录逻辑
// ------------------------------------
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', function(event) {
        event.preventDefault();
        
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value.trim();
        
        // 1. 密码加密
        const hashedPassword = md5(password);

        // 2. 验证用户
        const users = userStorage.getAll();
        const user = users.find(u => 
            u.username === username && u.password === hashedPassword
        ); 

        if (!user) {
            alert('用户名或密码错误！');
            return;
        }
        
        // 3. 保存登录状态
        const currentUser = { ...user }; 
        delete currentUser.password; 
        sessionStorage.setItem('currentUser', JSON.stringify(currentUser));

        // 4. 根据角色跳转
        if (user.role === 'admin') {
            window.location.href = 'admin/index.html';
        } else {
            window.location.href = 'user/index.html';
        }
    });
}

// ------------------------------------
// 注册逻辑
// ------------------------------------
const registerForm = document.getElementById('registerForm');
if (registerForm) {
    registerForm.addEventListener('submit', function(event) {
        event.preventDefault();
        
        const username = document.getElementById('username').value.trim();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value.trim();

        if (!username || !password) {
            alert('用户名和密码不能为空！');
            return;
        }
        
        // 检查用户名是否存在
        if (userStorage.getAll().find(u => u.username === username)) {
            alert('用户名已存在，请更换一个。');
            return;
        }

        const hashedPassword = md5(password);

        const newUser = {
            username,
            password: hashedPassword,
            email,
            role: 'user', // 默认角色为普通用户
        };

        try {
            userStorage.create(newUser);
            alert('注册成功！即将跳转到登录页。');
            window.location.href = 'index.html';
        } catch (e) {
            alert('注册失败，请重试。');
        }
    });
}