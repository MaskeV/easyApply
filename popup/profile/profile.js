document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('profile-form');
    const saveStatus = document.getElementById('save-status');
    
    // Field IDs mapping
    const fields = {
        'full-name': 'fullName',
        'first-name': 'firstName',
        'last-name': 'lastName',
        'email': 'email',
        'phone': 'phone',
        'address': 'address',
        'city': 'city',
        'state': 'state',
        'zip': 'zip',
        'country': 'country',
        'linkedin': 'linkedin',
        'portfolio': 'portfolio',
        'github': 'github',
        'years-experience': 'yearsExperience',
        'current-title': 'currentTitle',
        'resume-url': 'resumeUrl',
        'desired-salary': 'desiredSalary',
        'notice-period': 'noticePeriod',
        'work-authorization': 'workAuthorization',
        'notes': 'notes'
    };
    
    // Load saved profile data
    function loadProfile() {
        chrome.storage.local.get('userProfile', (result) => {
            const profile = result.userProfile || {};
            
            Object.entries(fields).forEach(([fieldId, storageKey]) => {
                const element = document.getElementById(fieldId);
                if (element && profile[storageKey]) {
                    element.value = profile[storageKey];
                }
            });
        });
    }
    
    // Save profile data
    function saveProfile() {
        const profile = {};
        
        Object.entries(fields).forEach(([fieldId, storageKey]) => {
            const element = document.getElementById(fieldId);
            if (element) {
                profile[storageKey] = element.value.trim();
            }
        });
        
        chrome.storage.local.set({ userProfile: profile }, () => {
            showStatus('Profile saved successfully!', 'success');
            
            // Sync with defaultFields for backward compatibility
            syncWithDefaultFields(profile);
        });
    }
    
    // Sync profile data with existing defaultFields
    function syncWithDefaultFields(profile) {
        chrome.storage.local.get('defaultFields', (result) => {
            const defaultFields = result.defaultFields || {};
            
            if (profile.firstName) defaultFields.FirstName = profile.firstName;
            if (profile.lastName) defaultFields.LastName = profile.lastName;
            if (profile.phone) defaultFields.PhoneNumber = profile.phone;
            if (profile.city) defaultFields.City = profile.city;
            if (profile.email) defaultFields.Email = profile.email;
            if (profile.yearsExperience) defaultFields.YearsOfExperience = profile.yearsExperience;
            
            chrome.storage.local.set({ defaultFields });
        });
    }
    
    // Show save status message
    function showStatus(message, type) {
        saveStatus.textContent = message;
        saveStatus.className = `save-status ${type}`;
        saveStatus.style.display = 'block';
        
        setTimeout(() => {
            saveStatus.style.display = 'none';
        }, 3000);
    }
    
    // Form submit handler
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        saveProfile();
    });
    
    // Reset button handler
    document.getElementById('reset-profile').addEventListener('click', () => {
        if (confirm('Are you sure you want to reset the form? Unsaved changes will be lost.')) {
            form.reset();
            showStatus('Form reset', 'error');
        }
    });
    
    // Export profile
    document.getElementById('export-profile').addEventListener('click', () => {
        chrome.storage.local.get('userProfile', (result) => {
            const profile = result.userProfile || {};
            const dataStr = JSON.stringify(profile, null, 2);
            const blob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            
            const link = document.createElement('a');
            link.href = url;
            link.download = `profile_${new Date().toISOString().slice(0, 10)}.json`;
            link.click();
            
            URL.revokeObjectURL(url);
            showStatus('Profile exported successfully!', 'success');
        });
    });
    
    // Import profile
    document.getElementById('import-profile').addEventListener('click', () => {
        document.getElementById('import-file').click();
    });
    
    document.getElementById('import-file').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const profile = JSON.parse(event.target.result);
                chrome.storage.local.set({ userProfile: profile }, () => {
                    loadProfile();
                    showStatus('Profile imported successfully!', 'success');
                });
            } catch (err) {
                showStatus('Error importing profile: Invalid JSON', 'error');
            }
        };
        reader.readAsText(file);
        
        // Reset file input
        e.target.value = '';
    });
    
    // Auto-save on first/last name change
    ['first-name', 'last-name'].forEach(id => {
        document.getElementById(id).addEventListener('change', () => {
            const firstName = document.getElementById('first-name').value.trim();
            const lastName = document.getElementById('last-name').value.trim();
            if (firstName && lastName) {
                document.getElementById('full-name').value = `${firstName} ${lastName}`;
            }
        });
    });
    
    // Load profile on page load
    loadProfile();
});