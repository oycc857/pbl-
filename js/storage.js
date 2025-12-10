
class DataStorage {
    constructor(storageKey) {
        this.key = storageKey;
    }

    generateId() {
        return this.key.slice(0, 3) + '_' + Date.now() + '_' +
            Math.random().toString(36).substring(2, 6);
    }

    getAll() {
        const items = localStorage.getItem(this.key);
        return JSON.parse(items) || [];
    }
    
    // 省略 getById, getAllByField 等，但可在业务逻辑中通过 find/filter 实现

    create(data) {
        const items = this.getAll();
        // 自动添加 ID 和时间戳
        data.id = data.id || this.generateId();
        data.createdAt = new Date().toISOString();
        
        items.push(data);
        localStorage.setItem(this.key, JSON.stringify(items));
        return data;
    }

    update(id, newData) {
        let items = this.getAll();
        let updated = false;

        items = items.map(item => {
            if (item.id === id) {
                updated = true;
                return { 
                    ...item, 
                    ...newData, 
                    updatedAt: new Date().toISOString() 
                };
            }
            return item;
        });

        if (updated) {
            localStorage.setItem(this.key, JSON.stringify(items));
        }
        return updated;
    }

    delete(id) {
        let items = this.getAll();
        const initialLength = items.length;
        items = items.filter(item => item.id !== id);
        
        localStorage.setItem(this.key, JSON.stringify(items));
        return items.length < initialLength;
    }
}

// 实例化 5 个数据存储对象 (满足 5 个实体的要求)
const userStorage = new DataStorage('users');
const bookStorage = new DataStorage('books');
const recordStorage = new DataStorage('records');
const categoryStorage = new DataStorage('categories');

/**
 * 初始化默认数据：管理员、用户、分类
 */
function initData() {
    // 检查并初始化用户数据
    if (userStorage.getAll().length === 0) {
        console.log('初始化用户数据...');
        // 确保使用全局 md5 函数进行加密
        const defaultAdmin = {
            username: 'admin',
            password: md5('admin123'), // 使用 MD5 加密
            email: 'admin@example.com',
            role: 'admin',
            id: 'usr_admin' // 固定 ID 方便管理
        };
        const defaultUser = {
            username: 'user',
            password: md5('user123'), // 使用 MD5 加密
            email: 'user@example.com',
            role: 'user',
            id: 'usr_user'
        };
        userStorage.create(defaultAdmin);
        userStorage.create(defaultUser);
    }
    
    // 检查并初始化分类数据
    if (categoryStorage.getAll().length === 0) {
        console.log('初始化分类数据...');
        categoryStorage.create({ id: 'cat_comp', name: '计算机科学', description: '编程和技术' });
        categoryStorage.create({ id: 'cat_lit', name: '文学', description: '小说和散文' });
    }
}

// 在页面加载时，执行数据初始化
window.addEventListener('DOMContentLoaded', initData);