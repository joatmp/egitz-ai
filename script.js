// ====== CONFIG ======
let API_KEY = localStorage.getItem('GEMINI_API_KEY') || null;
let SETTINGS = {
    temperature: parseFloat(localStorage.getItem('temp') || '0.7'),
    maxTokens: parseInt(localStorage.getItem('maxTokens') || '1024'),
};

// ====== DOM ELEMENTS ======
const chatBox = document.getElementById('chatBox');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const apiDot = document.getElementById('apiDot');
const apiKeyModal = document.getElementById('apiKeyModal');
const apiKeyInput = document.getElementById('apiKeyInput');
const settingsPanel = document.getElementById('settingsPanel');
const loadingSpinner = document.getElementById('loadingSpinner');
const tempSlider = document.getElementById('tempSlider');
const tempValue = document.getElementById('tempValue');
const maxTokensInput = document.getElementById('maxTokens');

// ====== INITIALIZATION ======
window.addEventListener('load', () => {
    if (API_KEY) {
        apiDot.style.boxShadow = '0 0 15px rgba(76, 175, 80, 0.6)';
        apiDot.textContent = '✓';
    }
    updateTempDisplay();
});

// ====== API KEY MANAGEMENT ======
function toggleApiModal() {
    apiKeyModal.classList.toggle('hidden');
    if (!apiKeyModal.classList.contains('hidden')) {
        apiKeyInput.focus();
    }
}

function saveApiKey() {
    const key = apiKeyInput.value.trim();
    if (!key) {
        alert('Please enter a valid API key');
        return;
    }
    
    API_KEY = key;
    localStorage.setItem('GEMINI_API_KEY', key);
    apiKeyInput.value = '';
    apiKeyModal.classList.add('hidden');
    
    // Update indicator
    apiDot.style.boxShadow = '0 0 15px rgba(76, 175, 80, 0.6)';
    apiDot.textContent = '✓';
    
    addMessage('bot', '🚕 EGITZ AI is now online! Your API key is secured. Send me a message!');
}

// Allow Enter key for API key
apiKeyInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') saveApiKey();
});

// ====== SETTINGS ======
function toggleSettings() {
    settingsPanel.classList.toggle('hidden');
}

function updateTemp(value) {
    SETTINGS.temperature = parseFloat(value);
    localStorage.setItem('temp', value);
    updateTempDisplay();
}

function updateTempDisplay() {
    tempValue.textContent = SETTINGS.temperature.toFixed(1);
}

function updateTokens(value) {
    SETTINGS.maxTokens = parseInt(value);
    localStorage.setItem('maxTokens', value);
}

function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
}

// Load dark mode preference
if (localStorage.getItem('darkMode') === 'true') {
    document.body.classList.add('dark-mode');
    document.getElementById('darkMode').checked = true;
}

// ====== CHAT FUNCTIONS ======
function addMessage(role, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = role === 'user' ? '👤' : '🤖';
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = content;
    
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(contentDiv);
    
    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
    
    // Remove welcome message on first actual message
    const welcome = chatBox.querySelector('.welcome-message');
    if (welcome && role === 'user') {
        welcome.remove();
    }
}

function showLoading() {
    loadingSpinner.classList.remove('hidden');
}

function hideLoading() {
    loadingSpinner.classList.add('hidden');
}

async function sendMessage() {
    if (!API_KEY) {
        alert('Please set your Gemini API key first (Click the yellow dot ↗)');
        toggleApiModal();
        return;
    }
    
    const message = messageInput.value.trim();
    if (!message) return;
    
    // Add user message to chat
    addMessage('user', message);
    messageInput.value = '';
    messageInput.style.height = 'auto';
    
    // Show loading
    showLoading();
    
    try {
        const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=' + API_KEY, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [
                    {
                        parts: [
                            {
                                text: message
                            }
                        ]
                    }
                ],
                generationConfig: {
                    temperature: SETTINGS.temperature,
                    maxOutputTokens: SETTINGS.maxTokens,
                    topP: 0.95,
                    topK: 64,
                },
            }),
        });
        
        const data = await response.json();
        hideLoading();
        
        if (!response.ok) {
            throw new Error(data.error?.message || 'API Error');
        }
        
        if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
            const botResponse = data.candidates[0].content.parts[0].text;
            addMessage('bot', botResponse);
        } else {
            addMessage('bot', '⚠️ No response received. Please try again.');
        }
    } catch (error) {
        hideLoading();
        console.error('Error:', error);
        addMessage('bot', `❌ Error: ${error.message}`);
    }
}

// ====== EVENT LISTENERS ======
sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// Auto-resize textarea
messageInput.addEventListener('input', () => {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
});

// ====== UTILITY ======
function clearChat() {
    if (confirm('Clear all messages?')) {
        chatBox.innerHTML = `
            <div class="welcome-message">
                <h2>Welcome to EGITZ AI 🚕</h2>
                <p>Your AI companion powered by Google Gemini</p>
                <p class="hint">Ready for a new conversation!</p>
            </div>
        `;
        messageInput.focus();
    }
}