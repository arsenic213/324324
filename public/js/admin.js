// Admin Panel JavaScript
let autoRefreshInterval = null;

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('refreshBtn').addEventListener('click', loadPendingLinks);
    document.getElementById('auto-refresh').addEventListener('change', toggleAutoRefresh);
    
    loadAdminKey();
    loadPendingLinks();
    setupAutoRefresh();
});

function getAdminKey() {
    return document.getElementById('admin-key').value;
}

function saveAdminKey() {
    localStorage.setItem('donutflip_admin_key', getAdminKey());
}

function loadAdminKey() {
    const savedKey = localStorage.getItem('donutflip_admin_key');
    if (savedKey) {
        document.getElementById('admin-key').value = savedKey;
    }
}

async function loadPendingLinks() {
    const adminKey = getAdminKey();
    saveAdminKey();
    
    if (!adminKey) {
        document.getElementById('pending-links-container').innerHTML = 
            `<p class="error">Please enter your admin key.</p>`;
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/pending-links?adminKey=${adminKey}`);
        const data = await response.json();
        
        const container = document.getElementById('pending-links-container');
        
        if (!response.ok) {
            container.innerHTML = `<p class="error">Error: ${data.error || 'Failed to load pending links'}</p>`;
            return;
        }
        
        if (!data.pendingLinks || data.pendingLinks.length === 0) {
                       container.innerHTML = `<p class="no-links">No pending link requests.</p>`;
            return;
        }
        
        let html = '';
        data.pendingLinks.forEach(link => {
            html += `
                <div class="pending-link">
                    <p><strong>Verification Bot:</strong> ${link.verificationBot}</p>
                    <p>
                        <strong>Minecraft Username:</strong> 
                        ${link.minecraftUsername}
                        ${link.isBedrock ? '<span class="bedrock-tag">Bedrock</span>' : ''}
                    </p>
                    <p><strong>Website User ID:</strong> ${link.websiteUserId}</p>
                    <p><strong>Expires In:</strong> ${link.expiresIn}</p>
                    <button onclick="verifyLink('${link.verificationBot}', '${link.minecraftUsername}')">
                        Verify TPA Request
                    </button>
                </div>
            `;
        });
        
        container.innerHTML = html;
        
    } catch (error) {
        console.error('Error loading pending links:', error);
        document.getElementById('pending-links-container').innerHTML = 
            `<p class="error">Error loading pending links. Please try again.</p>`;
    }
}

async function verifyLink(verificationBot, minecraftUsername) {
    const adminKey = getAdminKey();
    
    if (!adminKey) {
        showMessage('Please enter your admin key.', 'error');
        return;
    }
    
    try {
        const response = await fetch('/api/admin/verify-tpa', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                adminKey,
                verificationBot,
                minecraftUsername
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage(`Successfully verified link for ${minecraftUsername}`, 'success');
            loadPendingLinks(); // Refresh the list
        } else {
            showMessage(`Error: ${data.error || 'Failed to verify link'}`, 'error');
        }
        
    } catch (error) {
        console.error('Error verifying link:', error);
        showMessage('Error verifying link. Please try again.', 'error');
    }
}

function showMessage(message, type) {
    const container = document.getElementById('message-container');
    container.innerHTML = `<div class="${type}">${message}</div>`;
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        container.innerHTML = '';
    }, 5000);
}

function setupAutoRefresh() {
    const autoRefreshCheckbox = document.getElementById('auto-refresh');
    
    // Initial setup
    if (autoRefreshCheckbox.checked) {
        startAutoRefresh();
    }
}

function toggleAutoRefresh() {
    const autoRefreshCheckbox = document.getElementById('auto-refresh');
    
    if (autoRefreshCheckbox.checked) {
        startAutoRefresh();
    } else {
        stopAutoRefresh();
    }
}

function startAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
    }
    
    autoRefreshInterval = setInterval(() => {
        loadPendingLinks();
    }, 5000); // Refresh every 5 seconds
}

function stopAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
        autoRefreshInterval = null;
    }
}

