// js/user_app.js (核心逻辑修改)
// 依赖：../js/storage.js, ../js/auth.js

const currentUser = getCurrentUser();
if (currentUser) {
    document.getElementById('userName').textContent = currentUser.username;
}

// ------------------------------------
// 辅助函数
// ------------------------------------

/**
 * 加载分类过滤下拉框
 */
function loadCategoryFilter() {
    const categories = categoryStorage.getAll();
    const select = document.getElementById('categoryFilter');
    select.innerHTML = '<option value="">-- 所有分类 --</option>'; 
    
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.textContent = cat.name;
        select.appendChild(option);
    });

    // 绑定过滤事件
    select.addEventListener('change', filterAndRenderBooks);
}

// ------------------------------------
// 数据处理函数
// ------------------------------------

/**
 * 过滤和渲染图书列表的统一入口
 */
function filterAndRenderBooks() {
    const searchTerm = document.getElementById('searchBox').value.toLowerCase();
    const filterCategoryId = document.getElementById('categoryFilter').value;
    
    // 1. 获取所有数据
    const allBooks = bookStorage.getAll();
    const categories = categoryStorage.getAll();
    const records = recordStorage.getAll();

    const categoryMap = categories.reduce((map, cat) => { map[cat.id] = cat.name; return map; }, {});
    
    // 获取当前用户正在借阅的图书ID列表
    const borrowedBookIds = records
        .filter(r => r.userId === currentUser.id && !r.isReturned)
        .map(r => r.bookId);

    // 2. 过滤图书
    const filteredBooks = allBooks.filter(book => {
        const titleMatch = book.title.toLowerCase().includes(searchTerm);
        const authorMatch = book.author.toLowerCase().includes(searchTerm);
        const searchMatch = titleMatch || authorMatch;
        
        const categoryMatch = !filterCategoryId || book.categoryId === filterCategoryId;
        
        return searchMatch && categoryMatch;
    });

    // 3. 渲染列表
    const bookListBody = document.getElementById('bookList');
    bookListBody.innerHTML = '';
    
    if (filteredBooks.length === 0) {
        bookListBody.innerHTML = `<tr><td colspan="6" style="text-align: center;">没有找到符合条件的图书。</td></tr>`;
        return;
    }

    filteredBooks.forEach(book => {
        const row = bookListBody.insertRow();
        
        row.insertCell().textContent = book.title;
        row.insertCell().textContent = book.author;
        row.insertCell().textContent = categoryMap[book.categoryId] || 'N/A';
        row.insertCell().textContent = book.isbn;
        
        // 状态显示
        const stockCell = row.insertCell();
        stockCell.textContent = book.stock;
        stockCell.style.color = book.stock > 0 ? 'green' : 'red';

        const actionCell = row.insertCell();
        const borrowBtn = document.createElement('button');
        
        // 核心逻辑：库存 > 0 且用户未借阅此书
        if (book.stock > 0 && !borrowedBookIds.includes(book.id)) {
            borrowBtn.textContent = '借阅';
            borrowBtn.classList.add('btn-small', 'btn-primary');
            borrowBtn.onclick = () => borrowBook(book.id, book.title); 
        } else if (borrowedBookIds.includes(book.id)) {
            borrowBtn.textContent = '已借阅';
            borrowBtn.classList.add('btn-small');
            borrowBtn.disabled = true;
        } else {
            borrowBtn.textContent = '库存不足';
            borrowBtn.classList.add('btn-small', 'btn-secondary');
            borrowBtn.disabled = true;
        }

        actionCell.appendChild(borrowBtn);
    });
}

/**
 * 用户借阅图书 (Create Record & Update Book Stock)
 * ... (borrowBook 函数保持不变) ...
 */
function borrowBook(bookId, title) {
    if (confirm(`确定要借阅图书：《${title}》吗？`)) {
        
        // 1. 减少图书库存 (原子性操作)
        const book = bookStorage.getAll().find(b => b.id === bookId);
        if (!book || book.stock <= 0) {
            alert('借阅失败：库存不足或图书不存在。');
            return;
        }
        bookStorage.update(bookId, { stock: book.stock - 1 });

        // 2. 创建新的借阅记录
        const newRecord = {
            userId: currentUser.id,
            bookId: bookId,
            borrowDate: new Date().toISOString(),
            isReturned: false 
        };
        recordStorage.create(newRecord);

        alert(`《${title}》借阅成功！`);
        filterAndRenderBooks(); // 刷新列表
    }
}


// ------------------------------------
// 页面初始化及事件绑定
// ------------------------------------

// 绑定搜索事件
const searchBox = document.getElementById('searchBox');
if (searchBox) {
    searchBox.addEventListener('input', filterAndRenderBooks);
}

// 页面加载时执行
window.addEventListener('DOMContentLoaded', () => {
    loadCategoryFilter(); // 加载分类下拉框
    filterAndRenderBooks(); // 渲染初始图书列表
});