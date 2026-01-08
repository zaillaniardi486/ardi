document.addEventListener('DOMContentLoaded', function() {
    // Initialize system
    let currentQueue = null;
    let nextQueue = null;
    let history = [];
    let volume = 0.8;
    let totalCalled = 0;
    let totalSkipped = 0;

    // Initialize operators
    const operators = [
        { id: 1, name: "Operator 1", description: "Pendaftaran", active: false },
        { id: 2, name: "Operator 2", description: "Verifikasi Berkas", active: false },
        { id: 3, name: "Operator 3", description: "Administrasi", active: false },
        { id: 4, name: "Operator 4", description: "Tes Akademik", active: false },
        { id: 5, name: "Operator 5", description: "Wawancara", active: false },
        { id: 6, name: "Operator 6", description: "Pembayaran", active: false },
        { id: 7, name: "Operator 7", description: "Pengambilan Kartu", active: false },
        { id: 8, name: "Operator 8", description: "Informasi", active: false }
    ];

    // DOM Elements
    const elements = {
        currentNumber: document.getElementById('currentNumber'),
        currentOperator: document.getElementById('currentOperator'),
        nextNumber: document.getElementById('nextNumber'),
        nextOperator: document.getElementById('nextOperator'),
        queueInput: document.getElementById('queueInput'),
        operatorSelect: document.getElementById('operatorSelect'),
        callBtn: document.getElementById('callBtn'),
        skipBtn: document.getElementById('skipBtn'),
        resetBtn: document.getElementById('resetBtn'),
        decreaseBtn: document.getElementById('decreaseBtn'),
        increaseBtn: document.getElementById('increaseBtn'),
        volumeSlider: document.getElementById('volumeSlider'),
        volumeValue: document.getElementById('volumeValue'),
        testVoiceBtn: document.getElementById('testVoiceBtn'),
        operatorsGrid: document.getElementById('operatorsGrid'),
        historyBody: document.getElementById('historyBody'),
        clearHistoryBtn: document.getElementById('clearHistoryBtn'),
        totalCalled: document.getElementById('totalCalled'),
        totalSkipped: document.getElementById('totalSkipped'),
        statusText: document.getElementById('statusText'),
        currentDate: document.getElementById('currentDate'),
        currentTime: document.getElementById('currentTime')
    };

    // Speech Synthesis Setup
    const speech = window.speechSynthesis;
    let voices = [];
    
    // Load voices
    speech.onvoiceschanged = () => {
        voices = speech.getVoices();
    };

    // Get female voice
    function getFemaleVoice() {
        const femaleVoices = voices.filter(voice => 
            voice.name.toLowerCase().includes('female') || 
            voice.name.toLowerCase().includes('perempuan') ||
            voice.lang.startsWith('id')
        );
        
        return femaleVoices.length > 0 ? femaleVoices[0] : voices[0];
    }

    // Speak text function
    function speakText(text) {
        if (speech.speaking) {
            speech.cancel();
        }

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = getFemaleVoice();
        utterance.rate = 0.9;
        utterance.pitch = 1.2;
        utterance.volume = volume;
        utterance.lang = 'id-ID';

        speech.speak(utterance);
    }

    // Play notification sound
    function playNotificationSound() {
        const sound = document.getElementById('notificationSound');
        sound.volume = volume;
        sound.currentTime = 0;
        sound.play();
    }

    // Play beep sound
    function playBeepSound() {
        const sound = document.getElementById('beepSound');
        sound.volume = volume;
        sound.currentTime = 0;
        sound.play();
    }

    // Update date and time
    function updateDateTime() {
        const now = new Date();
        
        // Format date
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        elements.currentDate.textContent = now.toLocaleDateString('id-ID', options);
        
        // Format time
        const timeString = now.toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit' 
        });
        elements.currentTime.textContent = timeString;
    }

    // Update queue display
    function updateQueueDisplay() {
        if (currentQueue) {
            elements.currentNumber.textContent = currentQueue.number;
            elements.currentOperator.textContent = currentQueue.operator;
            elements.currentNumber.classList.add('calling');
            
            // Remove animation class after 1.5 seconds
            setTimeout(() => {
                elements.currentNumber.classList.remove('calling');
            }, 1500);
        } else {
            elements.currentNumber.textContent = '---';
            elements.currentOperator.textContent = 'Silakan panggil antrian';
        }

        if (nextQueue) {
            elements.nextNumber.textContent = nextQueue.number;
            elements.nextOperator.textContent = nextQueue.operator;
        } else {
            elements.nextNumber.textContent = '---';
            elements.nextOperator.textContent = 'Belum ditentukan';
        }
    }

    // Update operators display
    function updateOperatorsDisplay() {
        elements.operatorsGrid.innerHTML = '';
        
        operators.forEach(operator => {
            const operatorCard = document.createElement('div');
            operatorCard.className = `operator-card ${operator.active ? 'active' : ''}`;
            
            operatorCard.innerHTML = `
                <i class="fas fa-user-tie"></i>
                <div class="operator-info">
                    <h4>${operator.name}</h4>
                    <p>${operator.description}</p>
                </div>
                <div class="operator-status ${operator.active ? 'status-busy' : 'status-available'}">
                    ${operator.active ? 'Sibuk' : 'Tersedia'}
                </div>
            `;
            
            elements.operatorsGrid.appendChild(operatorCard);
        });
    }

    // Update history display
    function updateHistoryDisplay() {
        elements.historyBody.innerHTML = '';
        
        if (history.length === 0) {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td colspan="4" style="text-align: center; color: #888; padding: 30px;">
                    Belum ada riwayat panggilan
                </td>
            `;
            elements.historyBody.appendChild(row);
            return;
        }

        // Show last 10 entries (most recent first)
        const recentHistory = history.slice(-10).reverse();
        
        recentHistory.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${item.time}</td>
                <td><strong>${item.number}</strong></td>
                <td>${item.operator}</td>
                <td class="${item.status === 'called' ? 'status-called' : 'status-skipped'}">
                    ${item.status === 'called' ? 'Dipanggil' : 'Dilewati'}
                </td>
            `;
            elements.historyBody.appendChild(row);
        });
    }

    // Add to history
    function addToHistory(number, operatorName, status) {
        const now = new Date();
        const timeString = now.toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit' 
        });

        history.push({
            time: timeString,
            number: number,
            operator: operatorName,
            status: status
        });

        // Update counters
        if (status === 'called') {
            totalCalled++;
            elements.totalCalled.textContent = totalCalled;
        } else {
            totalSkipped++;
            elements.totalSkipped.textContent = totalSkipped;
        }

        updateHistoryDisplay();
        saveToLocalStorage();
    }

    // Call queue
    function callQueue() {
        const queueNumber = parseInt(elements.queueInput.value);
        const operatorId = parseInt(elements.operatorSelect.value);
        const operatorOption = elements.operatorSelect.options[elements.operatorSelect.selectedIndex];
        const operatorName = operatorOption.text;

        if (isNaN(queueNumber) || queueNumber < 1) {
            alert('Masukkan nomor antrian yang valid!');
            return;
        }

        // Set current and next queue
        nextQueue = currentQueue;
        currentQueue = {
            number: queueNumber,
            operator: operatorName,
            operatorId: operatorId
        };

        // Update operator status
        operators.forEach(op => {
            op.active = op.id === operatorId;
        });

        // Update displays
        updateQueueDisplay();
        updateOperatorsDisplay();

        // Play sounds
        playNotificationSound();

        // Speak queue number
        setTimeout(() => {
            const speechText = `Nomor antrian ${queueNumber}, silakan menuju ${operatorName}`;
            speakText(speechText);
            elements.statusText.innerHTML = '<i class="fas fa-volume-up"></i> Sedang memanggil...';
            
            setTimeout(() => {
                elements.statusText.innerHTML = '<i class="fas fa-check-circle"></i> Selesai memanggil';
            }, 3000);
        }, 500);

        // Add to history
        addToHistory(queueNumber, operatorName, 'called');

        // Auto-increment queue number for next call
        elements.queueInput.value = queueNumber + 1;
    }

    // Skip queue
    function skipQueue() {
        const queueNumber = parseInt(elements.queueInput.value);
        const operatorOption = elements.operatorSelect.options[elements.operatorSelect.selectedIndex];
        const operatorName = operatorOption.text;

        if (isNaN(queueNumber) || queueNumber < 1) {
            alert('Masukkan nomor antrian yang valid!');
            return;
        }

        playBeepSound();
        
        // Add to history as skipped
        addToHistory(queueNumber, operatorName, 'skipped');
        
        // Auto-increment queue number
        elements.queueInput.value = queueNumber + 1;
        
        // Update status
        elements.statusText.innerHTML = '<i class="fas fa-forward"></i> Antrian dilewati';
        
        setTimeout(() => {
            elements.statusText.innerHTML = '<i class="fas fa-pause-circle"></i> Menunggu';
        }, 2000);
    }

    // Reset system
    function resetSystem() {
        if (confirm('Apakah Anda yakin ingin mereset sistem? Riwayat akan tetap tersimpan.')) {
            currentQueue = null;
            nextQueue = null;
            
            // Reset operator status
            operators.forEach(op => {
                op.active = false;
            });
            
            // Update displays
            updateQueueDisplay();
            updateOperatorsDisplay();
            
            // Reset input
            elements.queueInput.value = 1;
            
            // Update status
            elements.statusText.innerHTML = '<i class="fas fa-redo"></i> Sistem direset';
            
            setTimeout(() => {
                elements.statusText.innerHTML = '<i class="fas fa-pause-circle"></i> Menunggu';
            }, 2000);
            
            saveToLocalStorage();
        }
    }

    // Clear history
    function clearHistory() {
        if (confirm('Apakah Anda yakin ingin menghapus semua riwayat?')) {
            history = [];
            totalCalled = 0;
            totalSkipped = 0;
            updateHistoryDisplay();
            elements.totalCalled.textContent = '0';
            elements.totalSkipped.textContent = '0';
            saveToLocalStorage();
        }
    }

    // Test voice
    function testVoice() {
        const testText = "Ini adalah tes suara sistem antrian SPMB SMA Negeri 1 Magetan";
        speakText(testText);
        elements.statusText.innerHTML = '<i class="fas fa-volume-up"></i> Sedang menguji suara...';
        
        setTimeout(() => {
            elements.statusText.innerHTML = '<i class="fas fa-check-circle"></i> Tes suara selesai';
        }, 3000);
    }

    // Save to localStorage
    function saveToLocalStorage() {
        const data = {
            currentQueue,
            nextQueue,
            history,
            totalCalled,
            totalSkipped,
            queueNumber: elements.queueInput.value
        };
        localStorage.setItem('queueSystemData', JSON.stringify(data));
    }

    // Load from localStorage
    function loadFromLocalStorage() {
        const savedData = localStorage.getItem('queueSystemData');
        if (savedData) {
            const data = JSON.parse(savedData);
            
            currentQueue = data.currentQueue;
            nextQueue = data.nextQueue;
            history = data.history || [];
            totalCalled = data.totalCalled || 0;
            totalSkipped = data.totalSkipped || 0;
            
            if (data.queueNumber) {
                elements.queueInput.value = data.queueNumber;
            }
            
            // Update operator status if current queue exists
            if (currentQueue) {
                operators.forEach(op => {
                    op.active = op.id === currentQueue.operatorId;
                });
            }
            
            // Update displays
            updateQueueDisplay();
            updateOperatorsDisplay();
            updateHistoryDisplay();
            elements.totalCalled.textContent = totalCalled;
            elements.totalSkipped.textContent = totalSkipped;
        }
    }

    // Initialize event listeners
    function initEventListeners() {
        // Call button
        elements.callBtn.addEventListener('click', callQueue);
        
        // Skip button
        elements.skipBtn.addEventListener('click', skipQueue);
        
        // Reset button
        elements.resetBtn.addEventListener('click', resetSystem);
        
        // Number controls
        elements.decreaseBtn.addEventListener('click', () => {
            const currentValue = parseInt(elements.queueInput.value);
            if (currentValue > 1) {
                elements.queueInput.value = currentValue - 1;
            }
        });
        
        elements.increaseBtn.addEventListener('click', () => {
            const currentValue = parseInt(elements.queueInput.value);
            elements.queueInput.value = currentValue + 1;
        });
        
        // Volume control
        elements.volumeSlider.addEventListener('input', (e) => {
            volume = e.target.value / 100;
            elements.volumeValue.textContent = `${e.target.value}%`;
            saveToLocalStorage();
        });
        
        // Test voice button
        elements.testVoiceBtn.addEventListener('click', testVoice);
        
        // Clear history button
        elements.clearHistoryBtn.addEventListener('click', clearHistory);
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Spacebar to call queue
            if (e.code === 'Space' && !e.target.matches('input, select, textarea')) {
                e.preventDefault();
                callQueue();
            }
            
            // Ctrl+R to reset
            if (e.ctrlKey && e.code === 'KeyR') {
                e.preventDefault();
                resetSystem();
            }
            
            // Ctrl+S to skip
            if (e.ctrlKey && e.code === 'KeyS') {
                e.preventDefault();
                skipQueue();
            }
        });
    }

    // Initialize system
    function initSystem() {
        // Load saved data
        loadFromLocalStorage();
        
        // Initialize event listeners
        initEventListeners();
        
        // Initialize date/time
        updateDateTime();
        setInterval(updateDateTime, 1000);
        
        // Initialize operators display
        updateOperatorsDisplay();
        
        // Auto-save every 30 seconds
        setInterval(saveToLocalStorage, 30000);
        
        // Initialize status
        elements.statusText.innerHTML = '<i class="fas fa-pause-circle"></i> Menunggu';
        
        // Load voices with fallback
        if (speechSynthesis.onvoiceschanged !== undefined) {
            speechSynthesis.onvoiceschanged = () => {
                voices = speechSynthesis.getVoices();
            };
        }
        
        console.log('Sistem Antrian SPMB SMA Negeri 1 Magetan telah siap!');
    }

    // Start the system
    initSystem();
});