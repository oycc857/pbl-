// js/book_management.js
// 依赖：../js/storage.js, '../js/auth.js'

// ------------------------------------
// 辅助函数：弹窗控制
// ------------------------------------
const bookFormPopup = document.getElementById('bookFormPopup');
const bookForm = document.getElementById('bookForm');

function showBookForm(book = null) {
    const title = document.getElementById('title');
    const author = document.getElementById('author');
    const isbn = document.getElementById('isbn');
    const stock = document.getElementById('stock');
    const bookId = document.getElementById('bookId');
    const formTitle = document.getElementById('formTitle');

    loadCategories(); // 每次打开弹窗都加载分类数据

    if (book) {
        // 编辑模式 (Update)
        formTitle.textContent = '编辑';
        bookId.value = book.id;
        title.value = book.title;
        author.value = book.author;
        isbn.value = book.isbn;
        stock.value = book.stock;
        // 延迟设置 value，确保 option 已加载
        setTimeout(() => {
            document.getElementById('categoryId').value = book.categoryId;
        }, 0);
    } else {
        // 新增模式 (Create)
        formTitle.textContent = '新增';
        bookForm.reset(); 
        bookId.value = '';
    }
    bookFormPopup.classList.add('show');
}

function hideBookForm() {
    bookFormPopup.classList.remove('show');
}

// ------------------------------------
// 数据处理函数
// ------------------------------------

/**
 * 加载所有分类数据到下拉框
 */
function loadCategories() {
    const categories = categoryStorage.getAll();
    const select = document.getElementById('categoryId');
    // 仅在下拉框为空时才添加 '请选择' 选项，并清空所有选项
    select.innerHTML = '<option value="">请选择分类</option>'; 
    
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.textContent = cat.name;
        select.appendChild(option);
    });
}

/**
 * 刷新图书列表 (Read) - 新增搜索和过滤逻辑
 */
function renderBookList(searchTerm = '') {
    const allBooks = bookStorage.getAll();
    const categories = categoryStorage.getAll();
    const categoryMap = categories.reduce((map, cat) => {
        map[cat.id] = cat.name;
        return map;
    }, {});

    // 1. 过滤逻辑：搜索书名、作者或 ISBN
    const filteredBooks = allBooks.filter(book => {
        if (!searchTerm) return true; // 如果没有搜索词，则返回所有图书

        const lowerCaseSearch = searchTerm.toLowerCase();
        
        // 检查书名、作者、ISBN
        return book.title.toLowerCase().includes(lowerCaseSearch) ||
               book.author.toLowerCase().includes(lowerCaseSearch) ||
               book.isbn.toLowerCase().includes(lowerCaseSearch);
    });

    const bookListBody = document.getElementById('bookList');
    bookListBody.innerHTML = ''; 

    if (filteredBooks.length === 0) {
        bookListBody.innerHTML = `<tr><td colspan="6" style="text-align: center;">没有找到图书或您尚未新增任何图书。</td></tr>`;
        return;
    }
    
    // 2. 渲染列表
    filteredBooks.forEach(book => {
        const row = bookListBody.insertRow();
        
        row.insertCell().textContent = book.title;
        row.insertCell().textContent = book.author;
        row.insertCell().textContent = book.isbn;
        // 确保能正确显示分类名称
        row.insertCell().textContent = categoryMap[book.categoryId] || '未知分类'; 
        row.insertCell().textContent = book.stock;

        const actionCell = row.insertCell();
        // ... (编辑和删除按钮代码保持不变) ...
        const editBtn = document.createElement('button');
        editBtn.textContent = '编辑';
        editBtn.classList.add('btn-small', 'btn-info');
        editBtn.onclick = () => showBookForm(book); 

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = '删除';
        deleteBtn.classList.add('btn-small', 'btn-danger');
        deleteBtn.onclick = () => deleteBook(book.id, book.title);

        actionCell.appendChild(editBtn);
        actionCell.appendChild(deleteBtn);
    });
}

// ------------------------------------
// 搜索事件绑定
// ------------------------------------

const searchBox = document.getElementById('searchBox');
if (searchBox) {
    // 监听输入事件，实时过滤
    searchBox.addEventListener('input', (event) => {
        renderBookList(event.target.value);
    });
}

// 页面加载完成时执行
window.addEventListener('DOMContentLoaded', () => {
    // 确保在页面加载时调用，第一次加载时 searchTerm 为空
    renderBookList(); 
});

/**
 * 删除图书 (Delete)
 */
function deleteBook(id, title) {
    if (confirm(`确定要删除图书：《${title}》吗？`)) {
        // 检查是否有未归还的借阅记录关联到此书
        const activeRecords = recordStorage.getAll().filter(r => r.bookId === id && !r.isReturned);
        if (activeRecords.length > 0) {
            alert(`删除失败：该图书有 ${activeRecords.length} 条未归还的借阅记录，请先处理。`);
            return;
        }

        const success = bookStorage.delete(id);
        if (success) {
            alert('图书删除成功！');
            renderBookList();
        } else {
            alert('删除失败，请检查数据。');
        }
    }
}


// ------------------------------------
// 表单提交事件 (Create & Update)
// ------------------------------------
bookForm.addEventListener('submit', function(event) {
    event.preventDefault();

    const bookId = document.getElementById('bookId').value;
    const newData = {
        title: document.getElementById('title').value,
        author: document.getElementById('author').value,
        isbn: document.getElementById('isbn').value,
        categoryId: document.getElementById('categoryId').value,
        stock: parseInt(document.getElementById('stock').value),
    };
    
    let isSuccess = false;

    if (bookId) {
        // 编辑模式 (Update)
        isSuccess = bookStorage.update(bookId, newData);
        if (isSuccess) alert('图书信息更新成功！');
    } else {
        // 新增模式 (Create)
        // 可选：检查 ISBN 是否重复
        const isExists = bookStorage.getAll().some(b => b.isbn === newData.isbn);
        if (isExists) {
            alert('ISBN 已存在，请检查。');
            return;
        }
        bookStorage.create(newData);
        isSuccess = true;
        alert('图书新增成功！');
    }

    if (isSuccess) {
        hideBookForm();
        renderBookList();
    } else {
         alert('操作失败，请检查输入。');
    }
});

// 页面加载完成时执行
window.addEventListener('DOMContentLoaded', renderBookList);