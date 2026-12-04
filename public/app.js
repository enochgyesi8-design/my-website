const form = document.getElementById('admissionForm');
const submitButton = document.getElementById('submitButton');
const recentList = document.getElementById('recentApplications');
const toast = document.getElementById('toast');

const socket = typeof io === 'function' ? io() : null;

function showToast(message, isError = false) {
    toast.textContent = message;
    toast.className = `toast show${isError ? ' error' : ''}`;
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.className = 'toast', 4500);
}

function statusClass(status) {
    return status.replace(/ /g, '-');
}

function escapeHtml(value) {
    return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
}

function addApplication(application) {
    const empty = recentList.querySelector('.empty-state');
    if (empty) empty.remove();

    const card = document.createElement('article');
    card.className = 'application-card';
    card.dataset.id = application.id;
    card.innerHTML = `
        <strong>${escapeHtml(application.firstName)} ${escapeHtml(application.lastName)}</strong>
        <small>${escapeHtml(application.gradeLevel)} · ${escapeHtml(application.id)}</small>
        <span class="status ${statusClass(application.status)}">${escapeHtml(application.status)}</span>`;
    <div><button onclick="admitApplication('${application.id}')">Admit</button>
    <div><button onclick="deleteApplication('${application.id}')">Delete</button></div>';
    recentList.prepend(card);
}

async function deleteApplication(id) {
  if (!confirm("Delete this applicant?")) return;
  await fetch(`/api/applications/${id}`, { method: 'DELETE' });
  location.reload();
}

async function admitApplication(id) {
  await fetch(`/api/applications/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'Admitted' })
  });
  location.reload();
}

async function loadApplications() {
    try {
        const response = await fetch('/api/applications');
        const data = await response.json();
        if (data.success && data.applications.length) {
            recentList.innerHTML = '';
            data.applications.forEach(addApplication);
        }
    } catch (error) {
        showToast('Could not load recent applications.', true);
    }
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    submitButton.disabled = true;
    submitButton.textContent = 'Submitting...';

    const payload = Object.fromEntries(new FormData(form));

    try {
        const response = await fetch('/api/applications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await response.json();

        if (!response.ok) throw new Error(data.message || 'Submission failed.');

        form.reset();
        showToast(`Application ${data.application.id} submitted successfully.`);
    } catch (error) {
        showToast(error.message, true);
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Submit Application';
    }
});

if (socket) {
    socket.on('applicationReceived', addApplication);
    socket.on('applicationUpdated', (application) => {
        const card = recentList.querySelector(`[data-id="${CSS.escape(application.id)}"]`);
        if (card) {
            const badge = card.querySelector('.status');
            badge.textContent = application.status;
            badge.className = `status ${statusClass(application.status)}`;
        }
    });
}

loadApplications();
