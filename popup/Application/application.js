document.addEventListener('DOMContentLoaded', () => {
    let applications = [];
    let currentEditId = null;
    
    // Load applications from storage
    function loadApplications() {
        chrome.storage.local.get('jobApplications', (result) => {
            applications = result.jobApplications || [];
            updateStatistics();
            renderApplications();
        });
    }
    
    // Save applications to storage
    function saveApplications() {
        chrome.storage.local.set({ jobApplications: applications });
    }
    
    // Update statistics
    function updateStatistics() {
        const total = applications.length;
        const today = getTodayCount();
        const week = getWeekCount();
        const month = getMonthCount();
        
        document.getElementById('total-applications').textContent = total;
        document.getElementById('today-applications').textContent = today;
        document.getElementById('week-applications').textContent = week;
        document.getElementById('month-applications').textContent = month;
    }
    
    // Count applications from today
    function getTodayCount() {
        const today = new Date().toDateString();
        return applications.filter(app => {
            const appDate = new Date(app.appliedDate).toDateString();
            return appDate === today;
        }).length;
    }
    
    // Count applications from this week
    function getWeekCount() {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return applications.filter(app => {
            return new Date(app.appliedDate) >= weekAgo;
        }).length;
    }
    
    // Count applications from this month
    function getMonthCount() {
        const monthAgo = new Date();
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        return applications.filter(app => {
            return new Date(app.appliedDate) >= monthAgo;
        }).length;
    }
    
    // Render applications list
    function renderApplications() {
        const listContainer = document.getElementById('applications-list');
        const emptyState = document.getElementById('empty-state');
        
        // Apply filters
        let filteredApps = filterApplications();
        
        if (filteredApps.length === 0) {
            emptyState.style.display = 'block';
            listContainer.querySelectorAll('.application-card').forEach(card => card.remove());
            return;
        }
        
        emptyState.style.display = 'none';
        listContainer.querySelectorAll('.application-card').forEach(card => card.remove());
        
        filteredApps.forEach(app => {
            const card = createApplicationCard(app);
            listContainer.appendChild(card);
        });
    }
    
    // Filter applications based on search and filters
    function filterApplications() {
        let filtered = [...applications];
        
        // Search filter
        const searchTerm = document.getElementById('search-input').value.toLowerCase();
        if (searchTerm) {
            filtered = filtered.filter(app => 
                app.company.toLowerCase().includes(searchTerm) ||
                app.title.toLowerCase().includes(searchTerm)
            );
        }
        
        // Status filter
        const statusFilter = document.getElementById('status-filter').value;
        if (statusFilter !== 'all') {
            filtered = filtered.filter(app => app.status === statusFilter);
        }
        
        // Sort
        const sortBy = document.getElementById('sort-by').value;
        filtered.sort((a, b) => {
            switch (sortBy) {
                case 'date-desc':
                    return new Date(b.appliedDate) - new Date(a.appliedDate);
                case 'date-asc':
                    return new Date(a.appliedDate) - new Date(b.appliedDate);
                case 'company':
                    return a.company.localeCompare(b.company);
                case 'title':
                    return a.title.localeCompare(b.title);
                default:
                    return 0;
            }
        });
        
        return filtered;
    }
    
    // Create application card HTML
    function createApplicationCard(app) {
        const card = document.createElement('div');
        card.className = 'application-card';
        card.dataset.id = app.id;
        
        const date = new Date(app.appliedDate);
        const formattedDate = date.toLocaleDateString();
        const formattedTime = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        card.innerHTML = `
            <div class="application-info">
                <div class="application-header">
                    <h3 class="job-title">${escapeHtml(app.title)}</h3>
                    <span class="status-badge status-${app.status}">${app.status}</span>
                </div>
                <p class="company-name">${escapeHtml(app.company)}</p>
                <div class="application-meta">
                    <span>📅 ${formattedDate}</span>
                    <span>🕒 ${formattedTime}</span>
                </div>
                ${app.link ? `<a href="${escapeHtml(app.link)}" target="_blank" class="application-link">${escapeHtml(app.link)}</a>` : ''}
                ${app.notes ? `<div class="application-notes">${escapeHtml(app.notes)}</div>` : ''}
            </div>
            <div class="application-actions">
                <button class="btn-open" onclick="openApplication('${app.id}')">Open</button>
                <button class="btn-edit" onclick="editApplication('${app.id}')">Edit</button>
                <button class="btn-delete" onclick="deleteApplication('${app.id}')">Delete</button>
            </div>
        `;
        
        return card;
    }
    
    // Escape HTML to prevent XSS
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // Open application link
    window.openApplication = function(id) {
        const app = applications.find(a => a.id === id);
        if (app && app.link) {
            window.open(app.link, '_blank');
        }
    };
    
    // Edit application
    window.editApplication = function(id) {
        const app = applications.find(a => a.id === id);
        if (!app) return;
        
        currentEditId = id;
        document.getElementById('edit-status').value = app.status;
        document.getElementById('edit-notes').value = app.notes || '';
        document.getElementById('editModal').style.display = 'block';
    };
    
    // Delete application
    window.deleteApplication = function(id) {
        if (confirm('Are you sure you want to delete this application?')) {
            applications = applications.filter(a => a.id !== id);
            saveApplications();
            updateStatistics();
            renderApplications();
        }
    };
    
    // Modal close handlers
    document.querySelector('.close').onclick = function() {
        document.getElementById('editModal').style.display = 'none';
    };
    
    document.querySelector('.btn-cancel').onclick = function() {
        document.getElementById('editModal').style.display = 'none';
    };
    
    window.onclick = function(event) {
        const modal = document.getElementById('editModal');
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    };
    
    // Edit form submit
    document.getElementById('edit-form').addEventListener('submit', (e) => {
        e.preventDefault();
        
        const app = applications.find(a => a.id === currentEditId);
        if (app) {
            app.status = document.getElementById('edit-status').value;
            app.notes = document.getElementById('edit-notes').value;
            saveApplications();
            renderApplications();
            document.getElementById('editModal').style.display = 'none';
        }
    });
    
    // Search and filter handlers
    document.getElementById('search-input').addEventListener('input', renderApplications);
    document.getElementById('status-filter').addEventListener('change', renderApplications);
    document.getElementById('sort-by').addEventListener('change', renderApplications);
    
    // Export applications
    document.getElementById('export-applications').addEventListener('click', () => {
        const dataStr = JSON.stringify(applications, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `job_applications_${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        
        URL.revokeObjectURL(url);
    });
    
    // Clear all applications
    document.getElementById('clear-all').addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all applications? This cannot be undone.')) {
            applications = [];
            saveApplications();
            updateStatistics();
            renderApplications();
        }
    });
    
    // Load applications on page load
    loadApplications();
    
    // Listen for storage changes
    chrome.storage.onChanged.addListener((changes) => {
        if (changes.jobApplications) {
            loadApplications();
        }
    });
});

// Function to add a new application (called from content script)
function addApplication(data) {
    chrome.storage.local.get('jobApplications', (result) => {
        const applications = result.jobApplications || [];
        
        const newApp = {
            id: Date.now().toString(),
            title: data.title || 'Unknown Position',
            company: data.company || 'Unknown Company',
            link: data.link || '',
            appliedDate: new Date().toISOString(),
            status: 'applied',
            notes: ''
        };
        
        applications.push(newApp);
        chrome.storage.local.set({ jobApplications: applications });
    });
}