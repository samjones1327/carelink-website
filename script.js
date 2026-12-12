// Mobile menu toggle
document.addEventListener('DOMContentLoaded', () => {
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      navLinks.classList.toggle('open');
      const isOpen = navLinks.classList.contains('open');
      menuToggle.setAttribute('aria-expanded', isOpen);
      menuToggle.textContent = isOpen ? '✕' : '☰';
    });
  }

  // Fade-in on scroll
  const fadeElements = document.querySelectorAll('.fade-in');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    fadeElements.forEach((el) => observer.observe(el));
  } else {
    fadeElements.forEach((el) => el.classList.add('visible'));
  }

  // Animated counters
  const counters = document.querySelectorAll('.stat-number[data-target]');
  if (counters.length && 'IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    counters.forEach((counter) => counterObserver.observe(counter));
  }

  // Contact form
  const form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', handleFormSubmit);

    // Real-time validation cleanup
    form.querySelectorAll('input, select, textarea').forEach((field) => {
      field.addEventListener('input', () => {
        const group = field.closest('.form-group');
        if (group) {
          group.classList.remove('has-error');
          const error = group.querySelector('.form-error');
          if (error) error.classList.remove('show');
        }
      });
    });
  }
});

function animateCounter(el) {
  const target = parseInt(el.getAttribute('data-target'), 10);
  const suffix = el.getAttribute('data-suffix') || '';
  const duration = 1500;
  const stepTime = 30;
  const steps = duration / stepTime;
  const increment = target / steps;
  let current = 0;

  const timer = setInterval(() => {
    current += increment;
    if (current >= target) {
      el.textContent = target + suffix;
      clearInterval(timer);
    } else {
      el.textContent = Math.floor(current) + suffix;
    }
  }, stepTime);
}

function handleFormSubmit(e) {
  e.preventDefault();
  const form = e.target;
  let isValid = true;

  // Clear previous errors
  form.querySelectorAll('.form-group').forEach((g) => g.classList.remove('has-error'));
  form.querySelectorAll('.form-error').forEach((er) => er.classList.remove('show'));

  // Required fields
  const required = form.querySelectorAll('[required]');
  required.forEach((field) => {
    const group = field.closest('.form-group');
    const value = field.value.trim();

    if (!value) {
      showError(group, 'Dit veld is verplicht.');
      isValid = false;
      return;
    }

    if (field.type === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        showError(group, 'Vul een geldig e-mailadres in.');
        isValid = false;
      }
    }

    if (field.type === 'tel') {
      const phoneRegex = /^[\d\s+\-()]{8,}$/;
      if (!phoneRegex.test(value)) {
        showError(group, 'Vul een geldig telefoonnummer in.');
        isValid = false;
      }
    }
  });

  if (!isValid) return;

  // Open e-mailprogramma met ingevuld bericht
  const val = (n) => (form.elements[n] ? form.elements[n].value.trim() : '');
  const sel = form.elements['subject'];
  const onderwerp = sel && sel.selectedIndex > 0 ? sel.options[sel.selectedIndex].text : 'Contact';
  const tekst = 'Naam: ' + val('firstname') + ' ' + val('lastname') +
    '\nE-mail: ' + val('email') + '\nTelefoon: ' + val('phone') +
    '\nOnderwerp: ' + onderwerp + '\n\n' + val('message');
  window.location.href = 'mailto:info@carelinkpgb.nl?subject=' +
    encodeURIComponent('Contactformulier website — ' + onderwerp) +
    '&body=' + encodeURIComponent(tekst);

  // Show success
  const successBox = form.querySelector('.form-success');
  if (successBox) {
    successBox.classList.add('show');
    successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  form.reset();

  setTimeout(() => {
    if (successBox) successBox.classList.remove('show');
  }, 8000);
}

function showError(group, message) {
  if (!group) return;
  group.classList.add('has-error');
  let error = group.querySelector('.form-error');
  if (!error) {
    error = document.createElement('div');
    error.className = 'form-error';
    group.appendChild(error);
  }
  error.textContent = message;
  error.classList.add('show');
}
