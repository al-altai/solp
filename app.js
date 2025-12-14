const API_URL = 'http://localhost:3000/api/issues';
let editingIssueId = null;

document.addEventListener('DOMContentLoaded', () => {
    loadIssues();

    document.getElementById('issue-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (editingIssueId) {
            await updateIssue();
        } else {
            await createIssue();
        }
    });

    document.getElementById('generate-report-btn').addEventListener('click', generateReport);
    document.getElementById('cancel-edit-btn').addEventListener('click', cancelEdit);
});

function loadIssues() {
    fetch(API_URL)
        .then(res => res.json())
        .then(issues => {
            displayIssues(issues);
            checkDailyFollowUp(issues);
        })
        .catch(error => console.error('Error:', error));
}

function displayIssues(issues) {
    const list = document.getElementById('issues-list');

    while (list.firstChild) {
        list.removeChild(list.firstChild);
    }

    if (!issues || issues.length === 0) {
        const p = document.createElement('p');
        p.style.textAlign = 'center';
        p.style.color = '#6b7280';
        p.textContent = 'لا توجد مشاكل مسجلة حالياً';
        list.appendChild(p);
        return;
    }

    issues.forEach(issue => {
        const card = document.createElement('div');
        card.className = 'issue-card';

        const infoDiv = document.createElement('div');
        infoDiv.className = 'issue-info';

        const h3 = document.createElement('h3');
        h3.textContent = issue.title + ' (' + issue.status + ')';

        const meta = document.createElement('div');
        meta.className = 'issue-meta';
        meta.textContent = issue.appType.join(', ') + ' | ' + issue.deviceType.join(', ') + ' | ' + issue.date;

        infoDiv.appendChild(h3);
        infoDiv.appendChild(meta);

        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'issue-actions';

        const editBtn = document.createElement('button');
        editBtn.className = 'btn-sm btn-link';
        editBtn.textContent = 'تعديل';
        editBtn.onclick = () => editIssue(issue);

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-sm btn-danger';
        deleteBtn.textContent = 'حذف';
        deleteBtn.onclick = () => deleteIssue(issue.id);

        actionsDiv.appendChild(editBtn);
        actionsDiv.appendChild(deleteBtn);

        card.appendChild(infoDiv);
        card.appendChild(actionsDiv);

        list.appendChild(card);
    });
}

async function createIssue() {
    const title = document.getElementById('title').value;
    const description = document.getElementById('description').value;
    const image = document.getElementById('image').files[0];

    const appTypes = Array.from(document.querySelectorAll('input[name="appType"]:checked')).map(el => el.value);
    const deviceTypes = Array.from(document.querySelectorAll('input[name="deviceType"]:checked')).map(el => el.value);

    if (appTypes.length === 0 || deviceTypes.length === 0) {
        alert('يرجى اختيار نوع التطبيق ونوع الجهاز');
        return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('appType', JSON.stringify(appTypes));
    formData.append('deviceType', JSON.stringify(deviceTypes));
    if (image) formData.append('image', image);

    try {
        await fetch(API_URL, {
            method: 'POST',
            body: formData
        });
        document.getElementById('issue-form').reset();
        setTimeout(loadIssues, 300);
    } catch (error) {
        console.error('Error creating issue:', error);
    }
}

function editIssue(issue) {
    editingIssueId = issue.id;

    document.getElementById('form-title').textContent = 'تعديل المشكلة';
    document.getElementById('submit-btn').textContent = 'حفظ التعديلات';
    document.getElementById('cancel-edit-btn').style.display = 'block';

    document.getElementById('title').value = issue.title;
    document.getElementById('description').value = issue.description;

    document.querySelectorAll('input[name="appType"]').forEach(checkbox => {
        checkbox.checked = issue.appType.includes(checkbox.value);
    });

    document.querySelectorAll('input[name="deviceType"]').forEach(checkbox => {
        checkbox.checked = issue.deviceType.includes(checkbox.value);
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function updateIssue() {
    const title = document.getElementById('title').value;
    const description = document.getElementById('description').value;
    const image = document.getElementById('image').files[0];

    const appTypes = Array.from(document.querySelectorAll('input[name="appType"]:checked')).map(el => el.value);
    const deviceTypes = Array.from(document.querySelectorAll('input[name="deviceType"]:checked')).map(el => el.value);

    if (appTypes.length === 0 || deviceTypes.length === 0) {
        alert('يرجى اختيار نوع التطبيق ونوع الجهاز');
        return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('appType', JSON.stringify(appTypes));
    formData.append('deviceType', JSON.stringify(deviceTypes));
    if (image) formData.append('image', image);

    try {
        await fetch(`${API_URL}/${editingIssueId}`, {
            method: 'PUT',
            body: formData
        });
        cancelEdit();
        setTimeout(loadIssues, 300);
    } catch (error) {
        console.error('Error updating issue:', error);
    }
}

function cancelEdit() {
    editingIssueId = null;
    document.getElementById('form-title').textContent = 'تسجيل مشكلة جديدة';
    document.getElementById('submit-btn').textContent = 'إضافة المشكلة';
    document.getElementById('cancel-edit-btn').style.display = 'none';
    document.getElementById('issue-form').reset();
}

async function deleteIssue(id) {
    if (!confirm('هل أنت متأكد من حذف هذه المشكلة؟')) return;
    try {
        await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        setTimeout(loadIssues, 300);
    } catch (error) {
        console.error('Error deleting issue:', error);
    }
}

async function generateReport() {
    // Open the HTML report page which supports printing/saving as PDF
    window.open('report.html', '_blank');
}

function checkDailyFollowUp(issues) {
    const container = document.getElementById('daily-check-container');
    container.innerHTML = '';

    const today = new Date().toISOString().split('T')[0];

    issues.forEach(issue => {
        let lastUpdateDate = issue.date;
        if (issue.history && issue.history.length > 0) {
            lastUpdateDate = issue.history[issue.history.length - 1].date;
        }

        if (issue.status === 'Unresolved' && lastUpdateDate < today) {
            const div = document.createElement('div');
            div.className = 'daily-check';
            div.innerHTML = `
                <h3>متابعة يومية: مشكلة رقم (${issue.id})</h3>
                <p><strong>${issue.title}</strong> (${issue.appType.join(', ')})</p>
                <p>هل تم حل هذه المشكلة اليوم؟</p>
                <div class="daily-actions">
                    <button onclick="updateIssueStatus(${issue.id}, true)" class="btn-yes">✔ نعم، تم حلها</button>
                    <button onclick="updateIssueStatus(${issue.id}, false)" class="btn-danger">✖ لا، لم تُحل بعد</button>
                </div>
            `;
            container.appendChild(div);
        }
    });
}

async function updateIssueStatus(id, solved) {
    try {
        await fetch(`${API_URL}/${id}/update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ solved })
        });
        setTimeout(loadIssues, 300);
    } catch (error) {
        console.error('Error updating issue:', error);
    }
}
