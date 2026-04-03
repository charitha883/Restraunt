
// ===== NovaForge Preview Guard =====
const IS_PREVIEW = window.location.protocol === "about:";
if (IS_PREVIEW) {
  console.warn("Preview mode active: backend calls disabled");
}

// --- API Helper and Auth Logic ---
        const API_BASE_URL = 'http://localhost:5001/api';
        let authToken = localStorage.getItem('authToken');
        let currentUser = null;

        /**
         * Centralized API fetch wrapper with authentication and error handling.
         * @param {string} url - The API endpoint.
         * @param {object} options - Fetch options (method, headers, body).
         * @param {HTMLElement} spinnerElement - Optional spinner element to show/hide.
         * @param {HTMLElement} alertElement - Optional alert element to display messages.
         * @returns {Promise<object>} - The JSON response from the API.
         */
        async function fetchWithAuth(url, options = {}, spinnerElement = null, alertElement = null) {
            if (spinnerElement) spinnerElement.classList.remove('hidden');
            if (alertElement) alertElement.classList.add('hidden');

            try {
                const headers = {
                    'Content-Type': 'application/json',
                    ...options.headers,
                };
                if (authToken) {
                    headers['Authorization'] = `Bearer ${authToken}`;
                }

                const response = await fetch(`${API_BASE_URL}${url}`, {
                    ...options,
                    headers,
                });

                const data = await response.json();

                if (!response.ok) {
                    const errorMessage = data.message || `API Error: ${response.statusText}`;
                    if (alertElement) {
                        alertElement.classList.remove('hidden');
                        alertElement.classList.remove('alert-success');
                        alertElement.classList.add('alert-error');
                        alertElement.textContent = errorMessage;
                    }
                    throw new Error(errorMessage);
                }

                if (alertElement) {
                    // Clear previous error, if any, and prepare for success
                    alertElement.classList.add('hidden');
                    alertElement.classList.remove('alert-error');
                }
                return data;

            } catch (error) {
                console.error('Fetch error:', error);
                if (alertElement && !alertElement.textContent.includes('API Error')) {
                    alertElement.classList.remove('hidden');
                    alertElement.classList.remove('alert-success');
                    alertElement.classList.add('alert-error');
                    alertElement.textContent = error.message || 'An unexpected error occurred.';
                }
                throw error; // Re-throw to allow calling functions to handle
            } finally {
                if (spinnerElement) spinnerElement.classList.add('hidden');
            }
        }

        // --- Auth UI Management ---
        const authModal = document.getElementById('auth-modal');
        const modalCloseBtn = authModal.querySelector('.modal-close');
        const loginPanel = document.getElementById('login-panel');
        const signupPanel = document.getElementById('signup-panel');
        const loginForm = document.getElementById('login-form');
        const signupForm = document.getElementById('signup-form');
        const showSignupBtn = document.getElementById('show-signup');
        const showLoginBtn = document.getElementById('show-login');

        const authBtnLogin = document.getElementById('auth-btn-login');
        const authBtnSignup = document.getElementById('auth-btn-signup');
        const authBtnProfile = document.getElementById('auth-btn-profile');
        const authBtnLogout = document.getElementById('auth-btn-logout');

        const loginAlert = document.getElementById('login-alert');
        const signupAlert = document.getElementById('signup-alert');
        const loginSpinner = document.getElementById('login-spinner');
        const signupSpinner = document.getElementById('signup-spinner');

        const profileSection = document.getElementById('profile-section');
        const profileUserName = document.getElementById('profile-user-name');
        const profileUserEmail = document.getElementById('profile-user-email');
        const profileUserDisplayName = document.getElementById('profile-user-display-name');
        const showProfileUpdateFormBtn = document.getElementById('show-profile-update-form-btn');
        const profileUpdateForm = document.getElementById('profile-update-form');
        const profileNameInput = document.getElementById('profile-name');
        const profileEmailInput = document.getElementById('profile-email');
        const profileUpdateAlert = document.getElementById('profile-update-alert');
        const profileUpdateSpinner = document.getElementById('profile-update-spinner');
        const profileLogoutBtn = document.getElementById('profile-logout-btn');


        function openAuthModal(panel = 'login') {
            authModal.classList.add('open');
            if (panel === 'login') {
                loginPanel.classList.remove('hidden');
                signupPanel.classList.add('hidden');
            } else {
                signupPanel.classList.remove('hidden');
                loginPanel.classList.add('hidden');
            }
            // Clear any previous alerts
            loginAlert.classList.add('hidden');
            signupAlert.classList.add('hidden');
        }

        function closeAuthModal() {
            authModal.classList.remove('open');
        }

        function updateAuthUI() {
            if (authToken && currentUser) {
                authBtnLogin.classList.add('hidden');
                authBtnSignup.classList.add('hidden');
                authBtnProfile.classList.remove('hidden');
                authBtnLogout.classList.remove('hidden');

                profileUserName.textContent = currentUser.name || currentUser.email.split('@')[0];
                profileUserEmail.textContent = currentUser.email;
                profileUserDisplayName.textContent = currentUser.name || 'Not Set';
                profileNameInput.value = currentUser.name || '';
                profileEmailInput.value = currentUser.email;

                profileSection.classList.remove('hidden');
            } else {
                authBtnLogin.classList.remove('hidden');
                authBtnSignup.classList.remove('hidden');
                authBtnProfile.classList.add('hidden');
                authBtnLogout.classList.add('hidden');
                profileSection.classList.add('hidden');
                profileUpdateForm.classList.add('hidden'); // Hide update form if user logs out
            }
        }

        async function getMyProfile() {
            if (!authToken) return;
            try {
                const data = await fetchWithAuth('/auth/me');
                currentUser = data.user;
                updateAuthUI();
            } catch (error) {
                console.error("Failed to fetch user profile:", error);
                // If token is invalid or expired, log out
                if (error.message.includes('Unauthorized') || error.message.includes('Invalid token')) {
                    logout();
                }
            }
        }

        async function logout() {
            authToken = null;
            currentUser = null;
            localStorage.removeItem('authToken');
            updateAuthUI();
            profileUpdateForm.classList.add('hidden'); // Ensure profile form is hidden on logout
            window.scrollTo(0, 0); // Scroll to top
        }

        // --- Event Listeners for Auth ---
        authBtnLogin.addEventListener('click', () => openAuthModal('login'));
        authBtnSignup.addEventListener('click', () => openAuthModal('signup'));
        modalCloseBtn.addEventListener('click', closeAuthModal);
        showSignupBtn.addEventListener('click', () => {
            loginPanel.classList.add('hidden');
            signupPanel.classList.remove('hidden');
        });
        showLoginBtn.addEventListener('click', () => {
            signupPanel.classList.add('hidden');
            loginPanel.classList.remove('hidden');
        });

        authBtnLogout.addEventListener('click', logout);
        profileLogoutBtn.addEventListener('click', logout);

        authBtnProfile.addEventListener('click', () => {
            // Smooth scroll to profile section
            document.getElementById('profile-section').scrollIntoView({ behavior: 'smooth' });
        });

        showProfileUpdateFormBtn.addEventListener('click', () => {
            profileUpdateForm.classList.toggle('hidden');
            if (!profileUpdateForm.classList.contains('hidden')) {
                // Populate current data
                profileNameInput.value = currentUser.name || '';
                profileEmailInput.value = currentUser.email; // Email is disabled for direct edit
            }
            profileUpdateAlert.classList.add('hidden'); // Clear alert on toggle
        });


        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = e.target.elements['login-email'].value;
            const password = e.target.elements['login-password'].value;
            try {
                const data = await fetchWithAuth('/auth/login', {
                    method: 'POST',
                    body: JSON.stringify({ email, password }),
                }, loginSpinner, loginAlert);

                authToken = data.token;
                localStorage.setItem('authToken', authToken);
                await getMyProfile(); // Fetch profile with new token
                closeAuthModal();
                loginAlert.classList.remove('alert-error');
                loginAlert.classList.add('alert-success');
                loginAlert.textContent = 'Login successful!';
                loginAlert.classList.remove('hidden');
                setTimeout(() => loginAlert.classList.add('hidden'), 3000);
            } catch (error) {
                // Error handled by fetchWithAuth
            }
        });

        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = e.target.elements['signup-email'].value;
            const password = e.target.elements['signup-password'].value;
            try {
                const data = await fetchWithAuth('/auth/signup', {
                    method: 'POST',
                    body: JSON.stringify({ email, password }),
                }, signupSpinner, signupAlert);

                authToken = data.token;
                localStorage.setItem('authToken', authToken);
                await getMyProfile(); // Fetch profile with new token
                closeAuthModal();
                signupAlert.classList.remove('alert-error');
                signupAlert.classList.add('alert-success');
                signupAlert.textContent = 'Account created and logged in!';
                signupAlert.classList.remove('hidden');
                setTimeout(() => signupAlert.classList.add('hidden'), 3000);
            } catch (error) {
                // Error handled by fetchWithAuth
            }
        });

        profileUpdateForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = profileNameInput.value;
            const email = profileEmailInput.value; // Disabled, but good to send if changed

            try {
                const data = await fetchWithAuth('/auth/profile', {
                    method: 'PUT',
                    body: JSON.stringify({ name, email }),
                }, profileUpdateSpinner, profileUpdateAlert);

                currentUser = data.user; // Update local user data
                updateAuthUI(); // Refresh UI with new data
                profileUpdateAlert.classList.remove('alert-error');
                profileUpdateAlert.classList.add('alert-success');
                profileUpdateAlert.textContent = 'Profile updated successfully!';
                profileUpdateAlert.classList.remove('hidden');
                setTimeout(() => profileUpdateAlert.classList.add('hidden'), 3000);
                profileUpdateForm.classList.add('hidden'); // Hide form after successful update
            } catch (error) {
                // Error handled by fetchWithAuth
            }
        });


        // --- Page Load Auth Check ---
        document.addEventListener('DOMContentLoaded', async () => {
            await getMyProfile(); // Attempt to load user profile on page load

            // --- Menu Tab Interaction ---
            const menuTabs = document.getElementById('menu-tabs');
            const menuItemsContainer = document.getElementById('menu-items-container');
            const allMenuItems = Array.from(menuItemsContainer.children); // Get all initial menu items

            menuTabs.addEventListener('click', (e) => {
                const clickedButton = e.target.closest('button');
                if (!clickedButton) return;

                // Remove active from all buttons
                menuTabs.querySelectorAll('button').forEach(btn => btn.classList.remove('active'));
                // Add active to clicked button
                clickedButton.classList.add('active');

                const category = clickedButton.dataset.category;

                allMenuItems.forEach(item => {
                    if (category === 'all' || item.dataset.category === category) {
                        item.style.display = 'flex'; // Show item
                    } else {
                        item.style.display = 'none'; // Hide item
                    }
                });
            });

            // --- FAQ Accordion Interaction ---
            document.querySelectorAll('.faq-question').forEach(question => {
                question.addEventListener('click', () => {
                    const answer = document.getElementById(question.getAttribute('aria-controls'));
                    const isExpanded = question.getAttribute('aria-expanded') === 'true';

                    question.setAttribute('aria-expanded', !isExpanded);
                    if (!isExpanded) {
                        answer.classList.add('show');
                        answer.style.maxHeight = answer.scrollHeight + 'px'; // Set max-height to scrollHeight for smooth transition
                    } else {
                        answer.style.maxHeight = '0'; // Collapse
                        answer.classList.remove('show');
                    }
                });
            });

            // --- Sticky Navigation Active State ---
            const sections = document.querySelectorAll('section');
            const navLinks = document.querySelectorAll('.main-nav .nav-link');

            const observerOptions = {
                root: null,
                rootMargin: '0px 0px -50% 0px', // When section midpoint enters viewport
                threshold: 0
            };

            const sectionObserver = new IntersectionObserver((entries, observer) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const id = entry.target.id;
                        navLinks.forEach(link => {
                            link.classList.remove('active');
                            if (link.getAttribute('href') === `#${id}`) {
                                link.classList.add('active');
                            }
                        });
                    }
                });
            }, observerOptions);

            sections.forEach(section => {
                sectionObserver.observe(section);
            });

            // --- Mobile Menu Toggle ---
            const menuToggle = document.querySelector('.menu-toggle');
            const navList = document.getElementById('nav-list');

            menuToggle.addEventListener('click', () => {
                navList.classList.toggle('open');
            });

            // Close mobile menu when a nav link is clicked
            navList.querySelectorAll('.nav-link').forEach(link => {
                link.addEventListener('click', () => {
                    navList.classList.remove('open');
                });
            });

        });