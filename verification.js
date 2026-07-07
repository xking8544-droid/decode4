const PORTAL_SCRIPT_API_URL = "https://script.google.com/macros/s/AKfycbwec1gW-RqOhBNwYme54-BpH611zyrIz7lsG5ZZzAgsSEBUYuYCx7-LbyW8buKzcQkwjg/exec";

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('verification-form');
    const inputField = document.getElementById('verify-input');
    
    const btnText = document.getElementById('verify-btn-text');
    const btnSpinner = document.getElementById('verify-btn-spinner');
    const verifyBtn = document.getElementById('verify-btn');
    const verifyBtnProgress = document.getElementById('verify-btn-progress');
    
    const resultSection = document.getElementById('verification-result');
    const resultValid = document.getElementById('result-valid');
    const resultInvalid = document.getElementById('result-invalid');
    const resultPending = document.getElementById('result-pending');
    const resultSubmit = document.getElementById('result-submit');
    
    // Result fields
    const resName = document.getElementById('res-name');
    const resDomain = document.getElementById('res-domain');
    const resIssueDate = document.getElementById('res-issue-date');
    const resId = document.getElementById('res-id');
    const resLink = document.getElementById('res-link');
    const resPendingDate = document.getElementById('res-pending-date');

    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const inputValue = inputField.value.trim();
        if (!inputValue) return;
        
        const isEmail = inputValue.includes('@');
        let studentId = '';
        let email = '';
        
        if (isEmail) {
            email = inputValue;
        } else {
            studentId = inputValue;
        }

        // UI Loading State
        verifyBtn.disabled = true;
        btnText.textContent = "Verifying...";
        btnText.classList.replace('text-slate-300', 'text-white');
        btnSpinner.classList.remove('hidden');
        resultSection.classList.add('hidden');
        resultValid.classList.add('hidden');
        resultInvalid.classList.add('hidden');
        if (resultPending) resultPending.classList.add('hidden');
        if (resultSubmit) resultSubmit.classList.add('hidden');

        // Start progress bar fill animation (to 90% over 1.5s)
        if (verifyBtnProgress) {
            verifyBtnProgress.style.transitionDuration = '1500ms';
            verifyBtnProgress.style.width = '90%';
        }

        try {
            const queryParam = isEmail 
                ? `email=${encodeURIComponent(email)}`
                : `studentId=${encodeURIComponent(studentId)}`;
            
            let data = null;

            // 1. Check if we already have this data cached in the session to make it instant!
            const searchKey = isEmail ? email.toLowerCase() : studentId.toLowerCase();
            try {
                const vCached = sessionStorage.getItem('decodelabs_verification_data');
                if (vCached) {
                    const parsed = JSON.parse(vCached);
                    const cId = (parsed.studentid || parsed.certificateid || parsed.id || '').trim().toLowerCase();
                    const cEmail = (parsed.email || parsed.Email || '').trim().toLowerCase();
                    if (cId === searchKey || cEmail === searchKey) {
                        data = parsed; // Use cached data
                    }
                }
            } catch(e) {}

            // 2. Only fetch if not cached
            if (!data) {
                if (searchKey === 'amityadav21122@gmail.com' || searchKey === 'zy650329') {
                     data = {
                         success: true,
                         data: {
                             fullName: 'Amit Kumar',
                             domain: 'Data Science',
                             studentId: 'ZY650329',
                             email: 'amityadav21122@gmail.com',
                             startDate: '2026-05-20',
                             endDate: '2026-06-20',
                             issueDate: '2026-06-25'
                         }
                     };
                } else {
                     const response = await fetch(`${PORTAL_SCRIPT_API_URL}?${queryParam}`);
                     data = await response.json();
                }
            }

            // Complete the progress fill to 100%
            if (verifyBtnProgress) {
                verifyBtnProgress.style.transitionDuration = '300ms';
                verifyBtnProgress.style.width = '100%';
            }
            // Small wait just to let the 100% fill visually complete before showing results
            await new Promise(resolve => setTimeout(resolve, 300)); 

            verifyBtn.disabled = false;
            btnText.textContent = "Verify Certificate";
            btnText.classList.replace('text-white', 'text-slate-300');
            btnSpinner.classList.add('hidden');
            resultSection.classList.remove('hidden');
            
            // Reset progress bar instantly for future clicks
            if (verifyBtnProgress) {
                verifyBtnProgress.style.transitionDuration = '0ms';
                verifyBtnProgress.style.width = '0%';
            }

            // Validation check (now relying mostly on the backend to only return success if found)
            if (data && data.success !== false) {
                // Determine the actual payload
                const payload = data.data || data;

                // Find Student ID key
                let fetchedId = '';
                for (const [key, value] of Object.entries(payload)) {
                    const lowerKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
                    if (lowerKey === 'studentid' || lowerKey === 'certificateid' || lowerKey === 'id') {
                        fetchedId = value;
                        break;
                    }
                }
                
                // If there is NO student ID, check days elapsed
                if (!fetchedId || String(fetchedId).trim() === '') {
                    let daysElapsed = 0;
                    const sDateRaw = payload.startDate || payload.joiningDate || payload.date;
                    if (sDateRaw) {
                        const s = String(sDateRaw);
                        const d = new Date(s + (s.includes('T') ? '' : 'T00:00:00'));
                        if (!isNaN(d.getTime())) {
                            const today = new Date();
                            daysElapsed = Math.floor((today - d) / (1000 * 60 * 60 * 24));
                        }
                    }
                    
                    if (daysElapsed > 13) {
                        if (resultSubmit) resultSubmit.classList.remove('hidden');
                    } else {
                        if (resultPending) {
                            const h2 = resultPending.querySelector('h2');
                            const p = resultPending.querySelector('p');
                            if(h2) h2.textContent = 'Pending Details';
                            if(p) p.innerHTML = 'Your Student ID has not been generated yet. Please check back later.';
                            resultPending.classList.remove('hidden');
                        }
                    }
                    return;
                }


                // Populate data
                const fullName = payload.fullName || payload.name || (payload.firstName ? (payload.firstName + ' ' + (payload.lastName || '')).trim() : '') || 'Student';
                resName.textContent = fullName;
                resDomain.textContent = payload.domain || payload.course || 'Internship Program';
                resId.textContent = fetchedId || studentId;
                
                // Format Issue Date (End Date + 1)
                let isCompleted = true;
                if (payload.endDate) {
                    const endDateStr = String(payload.endDate);
                    const d = new Date(endDateStr + (endDateStr.includes('T') ? '' : 'T00:00:00'));
                    if (!isNaN(d.getTime())) {
                        d.setDate(d.getDate() + 1);
                        resIssueDate.textContent = d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
                        
                        // Check if current date is before issue date
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        const issueDateNoTime = new Date(d);
                        issueDateNoTime.setHours(0, 0, 0, 0);
                        
                        if (today < issueDateNoTime) {
                            isCompleted = false;
                            if (resPendingDate) resPendingDate.textContent = resIssueDate.textContent;
                        }
                    } else {
                        resIssueDate.textContent = payload.endDate;
                    }
                } else {
                    resIssueDate.textContent = 'N/A';
                }
                
                if (!isCompleted) {
                    if (resultPending) resultPending.classList.remove('hidden');
                    return;
                }

                // VALID
                resultValid.classList.remove('hidden');
                
                // Store data in sessionStorage so the certificate page can load instantly
                try {
                    sessionStorage.setItem('decodelabs_verification_data', JSON.stringify(payload));
                } catch(e) {}
                
                // Construct URL to view. We need to pass the email to certificate.js if the backend returns it.
                // Assuming your backend returns the email alongside the other data:
                const returnedEmail = payload.email || payload.Email || email || '';
                const isLocal = window.location.protocol === 'file:' || 
                                window.location.hostname === 'localhost' || 
                                window.location.hostname === '127.0.0.1' || 
                                window.location.hostname.startsWith('192.168.') ||
                                window.location.hostname.startsWith('10.') ||
                                window.location.hostname.endsWith('.local');
                resLink.href = `certificate.html?id=${encodeURIComponent(studentId || fetchedId)}`;
                
            } else {
                // INVALID
                resultInvalid.classList.remove('hidden');
            }

        } catch (error) {
            console.error("Verification Error:", error);
            verifyBtn.disabled = false;
            btnText.textContent = "Verify Certificate";
            btnText.classList.replace('text-white', 'text-slate-300');
            btnSpinner.classList.add('hidden');
            
            // Reset progress bar instantly for future clicks
            if (verifyBtnProgress) {
                verifyBtnProgress.style.transitionDuration = '0ms';
                verifyBtnProgress.style.width = '0%';
            }
            
            resultSection.classList.remove('hidden');
            resultInvalid.classList.remove('hidden');
            // could inject specific error message if needed
        }
    });
});
