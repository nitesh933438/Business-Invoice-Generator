document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements - Auth
    const authContainer = document.getElementById('authContainer');
    const mainApp = document.getElementById('mainApp');
    const appActions = document.getElementById('appActions');
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const showSignup = document.getElementById('showSignup');
    const showLogin = document.getElementById('showLogin');
    const loginBtn = document.getElementById('loginBtn');
    const signupBtn = document.getElementById('signupBtn');
    const googleBtn = document.getElementById('googleBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const userNameDisplay = document.getElementById('userNameDisplay');

    // DOM Elements - App
    const itemsContainer = document.getElementById('itemsContainer');
    const addItemBtn = document.getElementById('addItemBtn');
    const previewItemsBody = document.getElementById('previewItemsBody');
    const taxRateInput = document.getElementById('taxRate');
    const printBtn = document.getElementById('printBtn');
    const saveBtn = document.getElementById('saveBtn');
    const historyList = document.getElementById('historyList');
    const newInvoiceBtn = document.getElementById('newInvoiceBtn');
    const logoInput = document.getElementById('logoInput');
    const logoPreviewContainer = document.getElementById('logoPreviewContainer');
    const logoPreview = document.getElementById('logoPreview');
    const invoiceStatus = document.getElementById('invoiceStatus');
    const previewStatus = document.getElementById('previewStatus');
    const generationTimestamp = document.getElementById('generationTimestamp');
    const invoiceDateInput = document.getElementById('invoiceDate');
    const historyBtn = document.getElementById('historyBtn');
    const historyModal = document.getElementById('historyModal');
    const closeHistoryBtn = document.getElementById('closeHistoryBtn');
    const userTrigger = document.getElementById('userTrigger');
    const userDropdown = document.getElementById('userDropdown');
    const userEmailDisplay = document.getElementById('userEmailDisplay');
    const userEmailSub = document.getElementById('userEmailSub');
    const userAvatar = document.getElementById('userAvatar');
    const switchAccountBtn = document.getElementById('switchAccountBtn');
    const saveStatus = document.getElementById('saveStatus');

    // State
    let currentUser = null;
    let currentInvoiceId = null;
    let currentLogoBase64 = null;
    let currentSignatureFont = "'Dancing Script', cursive";
    let items = [{ id: Date.now(), description: '', qty: 1, price: 0 }];

    // --- Authentication & Session ---

    auth.onAuthStateChanged((user) => {
        if (user) {
            currentUser = user;
            showApp();
            migrateLocalData(user);
        } else {
            currentUser = null;
            showAuth();
        }
    });

    function showAuth() {
        authContainer.style.display = 'flex';
        mainApp.style.display = 'none';
        appActions.style.display = 'none';
    }

    function showApp() {
        authContainer.style.display = 'none';
        mainApp.style.display = 'grid';
        appActions.style.display = 'flex';
        
        const displayName = currentUser.displayName || currentUser.email.split('@')[0];
        userNameDisplay.textContent = displayName;
        userEmailDisplay.textContent = currentUser.email;
        userEmailSub.textContent = currentUser.email;
        userAvatar.textContent = (currentUser.displayName || currentUser.email).charAt(0).toUpperCase();
        
        const savedProgress = localStorage.getItem('invoicy_current_draft');
        if (savedProgress) {
            loadInvoice(JSON.parse(savedProgress));
            showToast('Draft loaded automatically', 'info');
        } else {
            resetInvoice();
        }
        
        renderHistory();
    }

    // Auth Actions
    showSignup.onclick = (e) => {
        e.preventDefault();
        loginForm.style.display = 'none';
        signupForm.style.display = 'block';
        document.getElementById('authSubtitle').textContent = 'Create your account';
    };

    showLogin.onclick = (e) => {
        e.preventDefault();
        loginForm.style.display = 'block';
        signupForm.style.display = 'none';
        document.getElementById('authSubtitle').textContent = 'Sign in to manage your invoices';
    };

    signupBtn.onclick = async () => {
        const name = document.getElementById('signupName').value;
        const email = document.getElementById('signupEmail').value;
        const password = document.getElementById('signupPassword').value;
        if (!name || !email || !password) return showToast('Please fill all fields', 'error');
        try {
            const cred = await auth.createUserWithEmailAndPassword(email, password);
            await cred.user.updateProfile({ displayName: name });
            showToast('Account created successfully!', 'success');
        } catch (error) {
            showToast(error.message, 'error');
        }
    };

    loginBtn.onclick = async () => {
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        try {
            await auth.signInWithEmailAndPassword(email, password);
            showToast('Welcome back!', 'success');
        } catch (error) {
            showToast(error.message, 'error');
        }
    };

    googleBtn.onclick = async () => {
        try {
            await auth.signInWithPopup(googleProvider);
            showToast('Logged in with Google', 'success');
        } catch (error) {
            showToast(error.message, 'error');
        }
    };

    logoutBtn.onclick = () => {
        auth.signOut();
        showToast('Signed out successfully', 'info');
        localStorage.removeItem('invoicy_current_draft');
    };

    switchAccountBtn.onclick = () => {
        auth.signOut();
        showToast('Switching account...', 'info');
        localStorage.removeItem('invoicy_current_draft');
    };

    userTrigger.onclick = (e) => {
        e.stopPropagation();
        userDropdown.style.display = userDropdown.style.display === 'flex' ? 'none' : 'flex';
    };

    document.querySelectorAll('.sig-style-btn').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('.sig-style-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentSignatureFont = btn.dataset.font;
            document.getElementById('previewSignature').style.fontFamily = currentSignatureFont;
            showToast('Signature style updated', 'info');
            autoSaveDraft();
        };
    });

    historyBtn.onclick = () => {
        historyModal.style.display = 'flex';
        renderHistory();
        showToast('Loading history...', 'info');
    };

    closeHistoryBtn.onclick = () => {
        historyModal.style.display = 'none';
    };

    window.onclick = (e) => {
        if (e.target === historyModal) {
            historyModal.style.display = 'none';
        }
        if (userDropdown && !userTrigger.contains(e.target)) {
            userDropdown.style.display = 'none';
        }
    };

    newInvoiceBtn.onclick = () => {
        if (confirm('Start a new invoice? This will clear current progress.')) {
            resetInvoice();
            showToast('New invoice started', 'success');
        }
    };

    invoiceStatus.onchange = (e) => {
        updateStatusBadge(e.target.value);
        showToast(`Status updated to ${e.target.value}`, 'info');
        autoSaveDraft();
    };

    function updateStatusBadge(status) {
        previewStatus.textContent = status;
        previewStatus.className = 'status-badge ' + status.toLowerCase();
        
        const unpaidPreview = document.querySelector('.unpaid-only');
        const paidPreview = document.querySelector('.paid-only');
        const bankSidebar = document.getElementById('bankDetailsSection');
        const paidSidebar = document.getElementById('paidDetailsSection');

        if (status === 'Paid') {
            if (unpaidPreview) unpaidPreview.style.display = 'none';
            if (paidPreview) paidPreview.style.display = 'block';
            if (bankSidebar) bankSidebar.style.display = 'none';
            if (paidSidebar) paidSidebar.style.display = 'block';
            togglePaidFields();
            updatePaidReceipt();
        } else {
            if (unpaidPreview) unpaidPreview.style.display = 'block';
            if (paidPreview) paidPreview.style.display = 'none';
            if (bankSidebar) bankSidebar.style.display = 'block';
            if (paidSidebar) paidSidebar.style.display = 'none';
        }
    }

    // Toggle sidebar fields based on payment method
    function togglePaidFields() {
        const method = document.getElementById('paidMethod').value;
        const onlineFields = document.getElementById('onlinePaymentFields');
        const bankFields = document.getElementById('bankTransferFields');
        const checkFields = document.getElementById('checkFields');
        const upiRow = document.getElementById('clientUpiRow');

        if (method === 'Cash') {
            if (onlineFields) onlineFields.style.display = 'none';
        } else {
            if (onlineFields) onlineFields.style.display = 'block';
            
            // Show/hide method-specific sections
            if (bankFields) bankFields.style.display = (method === 'Bank Transfer') ? 'block' : 'none';
            if (checkFields) checkFields.style.display = (method === 'Check') ? 'block' : 'none';
            
            // UPI-based: Show Client UPI ID
            const isUpi = ['PhonePe', 'Google Pay', 'Paytm', 'UPI'].includes(method);
            if (upiRow) upiRow.style.display = isUpi ? 'block' : 'none';
        }
    }

    // Dynamically build paid receipt on invoice based on method
    function updatePaidReceipt() {
        const container = document.getElementById('paidReceiptPreview');
        if (!container) return;

        const method = document.getElementById('paidMethod').value;
        const date = document.getElementById('paidDate').value || '---';
        const payerName = document.getElementById('paidPayerName').value || '';
        const txnId = document.getElementById('paidTxnId').value || '';
        const refId = document.getElementById('paidRefId').value || '';
        const clientUpi = document.getElementById('clientUpiId') ? document.getElementById('clientUpiId').value : '';
        const senderAcc = document.getElementById('senderAccNo') ? document.getElementById('senderAccNo').value : '';
        const senderBank = document.getElementById('senderBankName') ? document.getElementById('senderBankName').value : '';
        const senderIfsc = document.getElementById('senderIfsc') ? document.getElementById('senderIfsc').value : '';
        const checkNum = document.getElementById('checkNumber') ? document.getElementById('checkNumber').value : '';
        const checkMicr = document.getElementById('checkMicr') ? document.getElementById('checkMicr').value : '';
        const checkBank = document.getElementById('checkBank') ? document.getElementById('checkBank').value : '';

        let html = `<p style="font-weight: 700; color: #059669; font-size: 0.75rem; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 1px;">✅ Payment Received:</p>`;
        html += `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 5px; font-size: 0.75rem; color: #064e3b;">`;
        html += `<div><strong>Method:</strong> ${method}</div>`;
        html += `<div><strong>Date:</strong> ${date}</div>`;

        if (payerName) {
            html += `<div><strong>Payer:</strong> ${payerName}</div>`;
        }

        if (method !== 'Cash') {
            // Common IDs - distributed across both columns
            if (txnId) html += `<div><strong>UTR / Txn ID:</strong> ${txnId}</div>`;
            if (refId && method !== 'Check') html += `<div><strong>Ref No.:</strong> ${refId}</div>`;
            
            // UPI-based: Client UPI ID
            if (['PhonePe', 'Google Pay', 'Paytm', 'UPI'].includes(method)) {
                if (clientUpi) html += `<div><strong>Client UPI:</strong> ${clientUpi}</div>`;
            }
            
            // Bank Transfer: Sender details
            if (method === 'Bank Transfer') {
                if (senderAcc) html += `<div><strong>Sender A/C:</strong> ${senderAcc}</div>`;
                if (senderBank) html += `<div><strong>Sender Bank:</strong> ${senderBank}</div>`;
                if (senderIfsc) html += `<div><strong>Sender IFSC:</strong> ${senderIfsc}</div>`;
            }
            
            // Check: Check details
            if (method === 'Check') {
                if (checkNum) html += `<div><strong>Check No.:</strong> ${checkNum}</div>`;
                if (checkMicr) html += `<div><strong>MICR Code:</strong> ${checkMicr}</div>`;
                if (checkBank) html += `<div><strong>Issuing Bank:</strong> ${checkBank}</div>`;
            }
        }

        html += `</div>`;
        container.innerHTML = html;
    }

    // Listen for payment method changes
    const paidMethodSelect = document.getElementById('paidMethod');
    if (paidMethodSelect) {
        paidMethodSelect.addEventListener('change', () => {
            togglePaidFields();
            updatePaidReceipt();
            autoSaveDraft();
        });
    }

    // Listen for all paid detail input changes
    ['paidTxnId', 'paidRefId', 'paidPayerName', 'paidDate', 'clientUpiId', 'senderAccNo', 'senderBankName', 'senderIfsc', 'checkNumber', 'checkMicr', 'checkBank'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', () => {
                updatePaidReceipt();
                autoSaveDraft();
            });
        }
    });

    logoInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 1024 * 1024) {
            showToast('Image size should be less than 1MB', 'error');
            logoInput.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onload = (event) => {
            currentLogoBase64 = event.target.result;
            logoPreview.src = currentLogoBase64;
            logoPreviewContainer.style.display = 'block';
            showToast('Logo uploaded successfully', 'success');
            autoSaveDraft();
        };
        reader.readAsDataURL(file);
    };

    async function migrateLocalData(user) {
        const localUsers = JSON.parse(localStorage.getItem('invoicy_users'));
        if (!localUsers) return;
        const oldUser = localUsers.find(u => u.email === user.email);
        if (oldUser && oldUser.invoices && oldUser.invoices.length > 0) {
            for (const inv of oldUser.invoices) {
                await db.collection('users').doc(user.uid).collection('invoices').doc(inv.id.toString()).set(inv);
            }
            const remainingUsers = localUsers.filter(u => u.email !== user.email);
            localStorage.setItem('invoicy_users', JSON.stringify(remainingUsers));
            showToast('Cloud migration complete!', 'success');
        }
    }

    function resetInvoice() {
        currentInvoiceId = null;
        currentLogoBase64 = null;
        logoInput.value = '';
        logoPreviewContainer.style.display = 'none';
        logoPreview.src = '';
        localStorage.removeItem('invoicy_current_draft');
        items = [{ id: Date.now(), description: '', qty: 1, price: 0 }];
        document.querySelectorAll('.sidebar .form-control').forEach(input => {
            if (!input.classList.contains('item-qty') && !input.classList.contains('item-price') && !input.classList.contains('item-desc')) {
                input.value = '';
            }
        });
        taxRateInput.value = 0;
        invoiceStatus.value = 'Draft';
        updateStatusBadge('Draft');
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        invoiceDateInput.value = now.toISOString().slice(0, 16);
        updateGenerationTimestamp();
        renderItems();
        updateTotals();
        updateAllPreviews();
        setupInputListeners();
    }

    function renderItems() {
        itemsContainer.innerHTML = '';
        previewItemsBody.innerHTML = '';
        items.forEach((item, index) => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'item-row';
            itemDiv.innerHTML = `
                <button class="remove-item" data-id="${item.id}">&times;</button>
                <div class="item-grid">
                    <div class="form-group" style="grid-column: span 3">
                        <label>Description</label>
                        <input type="text" class="form-control item-desc" value="${item.description}" data-index="${index}" placeholder="Service or product">
                    </div>
                    <div class="form-group">
                        <label>Qty</label>
                        <input type="number" class="form-control item-qty" value="${item.qty}" data-index="${index}" min="1">
                    </div>
                    <div class="form-group">
                        <label>Price</label>
                        <input type="number" class="form-control item-price" value="${item.price}" data-index="${index}" min="0" step="0.01">
                    </div>
                </div>
            `;
            itemsContainer.appendChild(itemDiv);
            const tr = document.createElement('tr');
            const total = (item.qty * item.price).toFixed(2);
            tr.innerHTML = `
                <td>${index + 1}</td>
                <td>${item.description || 'New Item'}</td>
                <td>${item.qty}</td>
                <td>₹${parseFloat(item.price).toFixed(2)}</td>
                <td style="text-align: right;">₹${total}</td>
            `;
            previewItemsBody.appendChild(tr);
        });
        attachItemListeners();
        updateTotals();
        adjustInvoiceScale();
    }

    function adjustInvoiceScale() {
        const paper = document.querySelector('.invoice-paper');
        const table = document.querySelector('.items-table');
        if (!paper || !table) return;
        const itemCount = items.length;
        table.classList.remove('compact', 'extra-compact');
        paper.classList.remove('compact-paper');
        if (itemCount > 10 && itemCount <= 18) {
            table.classList.add('compact');
            paper.classList.add('compact-paper');
        } else if (itemCount > 18) {
            table.classList.add('extra-compact');
            paper.classList.add('compact-paper');
        }
    }

    function attachItemListeners() {
        document.querySelectorAll('.item-desc').forEach(input => {
            input.oninput = (e) => {
                const idx = e.target.dataset.index;
                items[idx].description = e.target.value;
                updatePreviewRow(idx);
                autoSaveDraft();
            };
        });
        document.querySelectorAll('.item-qty, .item-price').forEach(input => {
            input.oninput = (e) => {
                const idx = e.target.dataset.index;
                const field = e.target.classList.contains('item-qty') ? 'qty' : 'price';
                items[idx][field] = parseFloat(e.target.value) || 0;
                updatePreviewRow(idx);
                updateTotals();
                autoSaveDraft();
            };
        });
        document.querySelectorAll('.remove-item').forEach(btn => {
            btn.onclick = (e) => {
                const id = parseInt(e.target.dataset.id);
                if (items.length > 1) {
                    items = items.filter(item => item.id !== id);
                    renderItems();
                    autoSaveDraft();
                    showToast('Item removed', 'info');
                } else {
                    showToast('At least one item is required', 'error');
                }
            };
        });
    }

    function updatePreviewRow(index) {
        const tr = previewItemsBody.children[index];
        if (!tr) return;
        const item = items[index];
        const total = (item.qty * item.price).toFixed(2);
        tr.cells[0].textContent = index + 1;
        tr.cells[1].textContent = item.description || 'New Item';
        tr.cells[2].textContent = item.qty;
        tr.cells[3].textContent = '₹' + parseFloat(item.price).toFixed(2);
        tr.cells[4].textContent = '₹' + total;
    }

    function updateTotals() {
        const subtotal = items.reduce((sum, item) => sum + (item.qty * item.price), 0);
        const taxRate = parseFloat(taxRateInput.value) || 0;
        const taxAmount = (subtotal * taxRate) / 100;
        const grandTotal = subtotal + taxAmount;
        document.getElementById('previewSubtotal').textContent = `₹${subtotal.toFixed(2)}`;
        document.getElementById('previewTaxRate').textContent = taxRate;
        document.getElementById('previewTaxAmount').textContent = `₹${taxAmount.toFixed(2)}`;
        document.getElementById('previewGrandTotal').textContent = `₹${grandTotal.toFixed(2)}`;
    }

    function setupInputListeners() {
        document.querySelectorAll('[data-preview]').forEach(input => {
            input.oninput = (e) => {
                const previewIds = e.target.dataset.preview.split(' ');
                previewIds.forEach(id => {
                    const previewEl = document.getElementById(id);
                    if (previewEl) {
                        if (e.target.type === 'datetime-local') {
                            previewEl.textContent = formatDateTime(e.target.value);
                        } else {
                            previewEl.textContent = e.target.value || e.target.placeholder;
                        }
                    }
                });
                autoSaveDraft();
            };
        });
        taxRateInput.oninput = () => {
            updateTotals();
            autoSaveDraft();
        };
    }

    function autoSaveDraft() {
        if (saveStatus) {
            saveStatus.textContent = 'Saving...';
            saveStatus.style.display = 'inline';
        }
        const invoiceData = getCurrentInvoiceData();
        localStorage.setItem('invoicy_current_draft', JSON.stringify(invoiceData));
        setTimeout(() => {
            if (saveStatus) saveStatus.textContent = 'Saved';
        }, 500);
    }

    function getCurrentInvoiceData() {
        return {
            id: currentInvoiceId,
            bizName: document.getElementById('bizName').value,
            bizEmail: document.getElementById('bizEmail').value,
            bizPhone: document.getElementById('bizPhone').value,
            bizAddress: document.getElementById('bizAddress').value,
            clientName: document.getElementById('clientName').value,
            clientEmail: document.getElementById('clientEmail').value,
            clientPhone: document.getElementById('clientPhone').value,
            clientAddress: document.getElementById('clientAddress').value,
            invoiceNum: document.getElementById('invoiceNum').value,
            invoiceDate: document.getElementById('invoiceDate').value,
            accHolderName: document.getElementById('accHolderName').value,
            bankName: document.getElementById('bankName').value,
            accountNum: document.getElementById('accountNum').value,
            ifscCode: document.getElementById('ifscCode').value,
            upiId: document.getElementById('upiId').value,
            paidMethod: document.getElementById('paidMethod').value,
            paidTxnId: document.getElementById('paidTxnId').value,
            paidRefId: document.getElementById('paidRefId').value,
            paidPayerName: document.getElementById('paidPayerName').value,
            clientUpiId: document.getElementById('clientUpiId') ? document.getElementById('clientUpiId').value : '',
            senderAccNo: document.getElementById('senderAccNo') ? document.getElementById('senderAccNo').value : '',
            senderBankName: document.getElementById('senderBankName') ? document.getElementById('senderBankName').value : '',
            senderIfsc: document.getElementById('senderIfsc') ? document.getElementById('senderIfsc').value : '',
            checkNumber: document.getElementById('checkNumber') ? document.getElementById('checkNumber').value : '',
            checkMicr: document.getElementById('checkMicr') ? document.getElementById('checkMicr').value : '',
            checkBank: document.getElementById('checkBank') ? document.getElementById('checkBank').value : '',
            paidDate: document.getElementById('paidDate').value,
            signatureName: document.getElementById('signatureName').value,
            signatureFont: currentSignatureFont,
            taxRate: taxRateInput.value,
            status: invoiceStatus.value,
            items: items,
            logo: currentLogoBase64
        };
    }

    function formatDateTime(val) {
        if (!val) return '---';
        const d = new Date(val);
        return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    function updateGenerationTimestamp() {
        if (generationTimestamp) {
            generationTimestamp.textContent = new Date().toLocaleString();
        }
    }

    function updateAllPreviews() {
        document.querySelectorAll('[data-preview]').forEach(input => {
            const previewIds = input.dataset.preview.split(' ');
            previewIds.forEach(id => {
                const previewEl = document.getElementById(id);
                if (previewEl) {
                    if (input.type === 'datetime-local') {
                        previewEl.textContent = formatDateTime(input.value);
                    } else {
                        previewEl.textContent = input.value || input.placeholder;
                    }
                }
            });
        });
    }

    addItemBtn.onclick = () => {
        items.push({ id: Date.now(), description: '', qty: 1, price: 0 });
        renderItems();
        showToast('New item added', 'success');
        autoSaveDraft();
    };

    async function renderHistory() {
        if (!currentUser) return;
        historyList.innerHTML = '<p class="empty-msg">📜 Loading History...</p>';
        try {
            const snapshot = await db.collection('users').doc(currentUser.uid).collection('invoices').orderBy('id', 'desc').get();
            historyList.innerHTML = '';
            if (snapshot.empty) {
                historyList.innerHTML = '<p class="empty-msg">No history found yet.</p>';
                return;
            }
            showToast('✅ History Loaded Successfully!', 'success');
            snapshot.forEach(docSnap => {
                const inv = docSnap.data();
                const div = document.createElement('div');
                div.className = 'history-item';
                div.innerHTML = `
                    <button class="delete-h-btn" data-id="${inv.id}">&times;</button>
                    <div class="h-num">${inv.invoiceNum || 'No Number'}</div>
                    <div class="h-client">${inv.clientName || 'Unnamed Client'}</div>
                    <div class="h-date">${inv.date}</div>
                `;
                div.onclick = (e) => {
                    if (e.target.classList.contains('delete-h-btn')) {
                        e.stopPropagation();
                        deleteInvoice(inv.id);
                    } else {
                        // Show opening notification
                        showToast('📂 Opening Invoice... Please wait.', 'info');
                        loadInvoice(inv);
                        historyModal.style.display = 'none';
                    }
                };
                historyList.appendChild(div);
            });
        } catch (error) {
            console.error("Error fetching history:", error);
            historyList.innerHTML = '<p class="empty-msg">Error loading history.</p>';
            showToast('Failed to load history', 'error');
        }
    }

    async function deleteInvoice(id) {
        if (!confirm('Delete this invoice forever?')) return;
        try {
            await db.collection('users').doc(currentUser.uid).collection('invoices').doc(id.toString()).delete();
            showToast('Invoice deleted forever', 'info');
            renderHistory();
        } catch (error) {
            showToast("Error deleting: " + error.message, 'error');
        }
    }

    function loadInvoice(inv) {
        currentInvoiceId = inv.id;
        document.getElementById('bizName').value = inv.bizName || '';
        document.getElementById('bizEmail').value = inv.bizEmail || '';
        document.getElementById('bizPhone').value = inv.bizPhone || '';
        document.getElementById('bizAddress').value = inv.bizAddress || '';
        document.getElementById('clientName').value = inv.clientName || '';
        document.getElementById('clientEmail').value = inv.clientEmail || '';
        document.getElementById('clientPhone').value = inv.clientPhone || '';
        document.getElementById('clientAddress').value = inv.clientAddress || '';
        document.getElementById('invoiceNum').value = inv.invoiceNum || '';
        document.getElementById('invoiceDate').value = inv.invoiceDate || '';
        document.getElementById('accHolderName').value = inv.accHolderName || '';
        document.getElementById('bankName').value = inv.bankName || '';
        document.getElementById('accountNum').value = inv.accountNum || '';
        document.getElementById('ifscCode').value = inv.ifscCode || '';
        document.getElementById('upiId').value = inv.upiId || '';
        document.getElementById('paidMethod').value = inv.paidMethod || 'Cash';
        document.getElementById('paidTxnId').value = inv.paidTxnId || '';
        document.getElementById('paidRefId').value = inv.paidRefId || '';
        document.getElementById('paidPayerName').value = inv.paidPayerName || '';
        if (document.getElementById('clientUpiId')) document.getElementById('clientUpiId').value = inv.clientUpiId || '';
        if (document.getElementById('senderAccNo')) document.getElementById('senderAccNo').value = inv.senderAccNo || '';
        if (document.getElementById('senderBankName')) document.getElementById('senderBankName').value = inv.senderBankName || '';
        if (document.getElementById('senderIfsc')) document.getElementById('senderIfsc').value = inv.senderIfsc || '';
        if (document.getElementById('checkNumber')) document.getElementById('checkNumber').value = inv.checkNumber || '';
        if (document.getElementById('checkMicr')) document.getElementById('checkMicr').value = inv.checkMicr || '';
        if (document.getElementById('checkBank')) document.getElementById('checkBank').value = inv.checkBank || '';
        document.getElementById('paidDate').value = inv.paidDate || '';
        document.getElementById('signatureName').value = inv.signatureName || '';
        if (inv.signatureFont) {
            currentSignatureFont = inv.signatureFont;
            document.getElementById('previewSignature').style.fontFamily = currentSignatureFont;
            document.querySelectorAll('.sig-style-btn').forEach(btn => {
                if (btn.dataset.font === inv.signatureFont) btn.classList.add('active');
                else btn.classList.remove('active');
            });
        }
        taxRateInput.value = inv.taxRate || 0;
        invoiceStatus.value = inv.status || 'Draft';
        updateStatusBadge(inv.status || 'Draft');
        items = JSON.parse(JSON.stringify(inv.items));
        if (inv.logo) {
            currentLogoBase64 = inv.logo;
            logoPreview.src = inv.logo;
            logoPreviewContainer.style.display = 'block';
        } else {
            currentLogoBase64 = null;
            logoPreviewContainer.style.display = 'none';
        }
        renderItems();
        updateAllPreviews();
        updateTotals();
        
        // Clear previous 'Opening' toast and show success
        const existingToasts = document.querySelectorAll('.toast.info');
        existingToasts.forEach(t => t.remove());
        showToast('✅ SUCCESS: Invoice Loaded Successfully!', 'success');
    }

    saveBtn.onclick = async () => {
        if (!currentUser) return showToast("Please sign in to save invoices.", 'error');
        
        const originalText = saveBtn.innerHTML;
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<span class="loading-spinner"></span> Saving...';
        
        try {
            showToast("Saving to Cloud... Please wait.", "info");
            
            if (!currentInvoiceId) currentInvoiceId = Date.now();
            
            const invoiceData = getCurrentInvoiceData();
            invoiceData.id = currentInvoiceId;
            invoiceData.date = new Date().toLocaleDateString();
            
            await db.collection('users').doc(currentUser.uid).collection('invoices').doc(currentInvoiceId.toString()).set(invoiceData);
            
            await renderHistory();
            localStorage.removeItem('invoicy_current_draft');
            
            // Clear any previous toasts and show success
            const existingToasts = document.querySelectorAll('.toast.info');
            existingToasts.forEach(t => t.remove());
            
            showToast('✅ SUCCESS: Invoice Saved Permanently to Cloud!', 'success');
            
            // Visual confirmation on the button itself
            saveBtn.innerHTML = '✅ Saved!';
            saveBtn.style.background = 'var(--success-gradient)';
            
            setTimeout(() => {
                saveBtn.innerHTML = originalText;
                saveBtn.style.background = ''; // Reset to CSS default
            }, 2000);

        } catch (error) {
            showToast("❌ Error saving: " + error.message, 'error');
            console.error("Save error:", error);
        } finally {
            saveBtn.disabled = false;
            // Only reset if it's not in the temporary 'Saved!' state
            if (saveBtn.innerHTML !== '✅ Saved!') {
                saveBtn.innerHTML = originalText;
            }
        }
    };

    function showToast(message, type = 'info') {
        let toastContainer = document.getElementById('toastContainer');
        if (!toastContainer) {
            toastContainer = document.createElement('div');
            toastContainer.id = 'toastContainer';
            toastContainer.className = 'toast-container';
            document.body.appendChild(toastContainer);
        }
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        let icon = '🔔';
        if (type === 'success') icon = '✅';
        if (type === 'error') icon = '❌';
        toast.innerHTML = `<span>${icon}</span> ${message}`;
        toastContainer.appendChild(toast);
        console.log(`[Toast] ${type}: ${message}`);
        setTimeout(() => {
            toast.classList.add('fade-out');
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }

    printBtn.onclick = () => {
        updateGenerationTimestamp();
        const element = document.getElementById('invoicePaper');
        const client = document.getElementById('clientName').value.trim() || 'Client';
        const business = document.getElementById('bizName').value.trim() || 'Business';
        const num = document.getElementById('invoiceNum').value.trim() || 'New';
        const safeName = `Invoice_${client}_${business}_${num}`.replace(/[/\\?%*:|"<>]/g, '-');
        const opt = {
            margin:       0,
            filename:     `${safeName}.pdf`,
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { scale: 2, useCORS: true, logging: false, letterRendering: true },
            jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' },
            pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] }
        };
        showToast('Generating Single Page PDF...', 'success');
        html2pdf().set(opt).from(element).save().then(() => {
            showToast('PDF Downloaded!', 'success');
        });
    };

    updateAllPreviews();
    setupInputListeners();
    updateGenerationTimestamp();
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    invoiceDateInput.value = now.toISOString().slice(0, 16);
});
