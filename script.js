document.addEventListener('DOMContentLoaded', function() {
    // Mobile Menu Toggle
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const nav = document.querySelector('nav');
    const header = document.querySelector('header');
    let mobileMenu, overlay;

    // Create mobile menu and overlay if they don't exist
    if (!document.querySelector('.mobile-menu')) {
        // Create mobile menu
        mobileMenu = document.createElement('div');
        mobileMenu.className = 'mobile-menu';
        mobileMenu.innerHTML = nav.innerHTML;
        document.body.appendChild(mobileMenu);

        // Create overlay
        overlay = document.createElement('div');
        overlay.className = 'overlay';
        document.body.appendChild(overlay);
    } else {
        mobileMenu = document.querySelector('.mobile-menu');
        overlay = document.querySelector('.overlay');
    }

    // Toggle mobile menu
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', function() {
            mobileMenu.classList.toggle('active');
            overlay.classList.toggle('active');
            document.body.classList.toggle('no-scroll');
            this.classList.toggle('active');
        });
    }
    
    // Close mobile menu when clicking on overlay
    overlay.addEventListener('click', function() {
        mobileMenu.classList.remove('active');
        overlay.classList.remove('active');
        document.body.classList.remove('no-scroll');
        if (mobileMenuBtn) {
            mobileMenuBtn.classList.remove('active');
        }
    });

    // Close mobile menu when clicking on a link
    mobileMenu.querySelectorAll('a').forEach(function(link) {
        link.addEventListener('click', function() {
            mobileMenu.classList.remove('active');
            overlay.classList.remove('active');
            document.body.classList.remove('no-scroll');
            if (mobileMenuBtn) {
                mobileMenuBtn.classList.remove('active');
            }
        });
    });
    
    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            // Only process links that point to an element on the current page
            const targetId = this.getAttribute('href');
            if (targetId.startsWith('#')) {
                const targetElement = document.querySelector(targetId);
                
                if (targetElement) {
                    e.preventDefault();
                    
                    // Close mobile menu if open
                    if (nav.classList.contains('active')) {
                        nav.classList.remove('active');
                        if (mobileMenuBtn) {
                            mobileMenuBtn.classList.remove('active');
                        }
                    }
                    
                    window.scrollTo({
                        top: targetElement.offsetTop - 80, // Adjust for header height
                        behavior: 'smooth'
                    });
                }
            }
        });
    });
    
    // Add fixed header on scroll
    const header = document.querySelector('header');
    const scrollThreshold = 100;
    
    function toggleFixedHeader() {
        if (window.scrollY > scrollThreshold) {
            header.classList.add('fixed');
        } else {
            header.classList.remove('fixed');
        }
    }
    
    window.addEventListener('scroll', toggleFixedHeader);
    toggleFixedHeader(); // Initial check
    
    // FAQ items toggle (if present on the page)
    const faqQuestions = document.querySelectorAll('.faq-question');
    
    faqQuestions.forEach(question => {
        question.addEventListener('click', function() {
            const answer = this.nextElementSibling;
            const isOpen = this.classList.contains('active');
            
            // Close all other answers
            document.querySelectorAll('.faq-question.active').forEach(activeQuestion => {
                if (activeQuestion !== this) {
                    activeQuestion.classList.remove('active');
                    activeQuestion.nextElementSibling.style.maxHeight = null;
                }
            });
            
            // Toggle current answer
            if (!isOpen) {
                this.classList.add('active');
                answer.style.maxHeight = answer.scrollHeight + 'px';
            } else {
                this.classList.remove('active');
                answer.style.maxHeight = null;
            }
        });
    });
    
    // SVG Animation on scroll
    const animateSVGOnScroll = () => {
        const svgIcons = document.querySelectorAll('.svg-icon');
        
        svgIcons.forEach(icon => {
            const iconPosition = icon.getBoundingClientRect().top;
            const screenPosition = window.innerHeight / 1.3;
            
            if (iconPosition < screenPosition) {
                if (!icon.classList.contains('draw-animation') && 
                    !icon.classList.contains('pulse-animation') && 
                    !icon.classList.contains('rotate-animation')) {
                    icon.classList.add('draw-animation');
                }
            }
        });
    };
    
    window.addEventListener('scroll', animateSVGOnScroll);
    animateSVGOnScroll(); // Initial check
    
    // Form validation for contact form
    const contactForm = document.getElementById('contact-form');
    
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // Basic validation
            let isValid = true;
            const nameInput = document.getElementById('name');
            const emailInput = document.getElementById('email');
            const phoneInput = document.getElementById('phone');
            const messageInput = document.getElementById('message');
            
            // Reset previous error messages
            document.querySelectorAll('.error-message').forEach(el => el.remove());
            
            // Validate name
            if (!nameInput.value.trim()) {
                showError(nameInput, 'الرجاء إدخال الاسم');
                isValid = false;
            }
            
            // Validate email
            if (!emailInput.value.trim() || !isValidEmail(emailInput.value)) {
                showError(emailInput, 'الرجاء إدخال بريد إلكتروني صحيح');
                isValid = false;
            }
            
            // Validate phone
            if (!phoneInput.value.trim() || !isValidPhone(phoneInput.value)) {
                showError(phoneInput, 'الرجاء إدخال رقم هاتف صحيح');
                isValid = false;
            }
            
            // Validate message
            if (!messageInput.value.trim()) {
                showError(messageInput, 'الرجاء إدخال رسالتك');
                isValid = false;
            }
            
            // If valid, submit the form (in a real scenario, you would send the data to a server)
            if (isValid) {
                // Show success message
                const successMessage = document.createElement('div');
                successMessage.className = 'success-message';
                successMessage.textContent = 'تم إرسال رسالتك بنجاح. سنتواصل معك قريبًا.';
                contactForm.appendChild(successMessage);
                
                // Reset form
                contactForm.reset();
                
                // Remove success message after 5 seconds
                setTimeout(() => {
                    successMessage.remove();
                }, 5000);
            }
        });
    }
    
    // Helper functions for form validation
    function showError(input, message) {
        const errorMessage = document.createElement('div');
        errorMessage.className = 'error-message';
        errorMessage.textContent = message;
        input.parentNode.appendChild(errorMessage);
        input.classList.add('error');
    }
    
    function isValidEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }
    
    function isValidPhone(phone) {
        // Basic validation for Egyptian phone numbers
        const re = /^01[0-2,5]{1}[0-9]{8}$/;
        return re.test(phone);
    }
    
    // تفعيل تأثيرات الظهور عند التمرير
    const animateOnScroll = () => {
        const elements = document.querySelectorAll('.fade-in');
        
        elements.forEach(element => {
            const elementPosition = element.getBoundingClientRect().top;
            const screenPosition = window.innerHeight / 1.2;
            
            if (elementPosition < screenPosition) {
                element.classList.add('active');
            }
        });
    };
    
    window.addEventListener('scroll', animateOnScroll);
    // فحص أولي للعناصر المرئية عند تحميل الصفحة
    setTimeout(animateOnScroll, 300);
});