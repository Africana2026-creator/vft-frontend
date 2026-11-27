// Shared frontend helpers for the Victoria Falls Transporters website.
document.addEventListener('DOMContentLoaded', () => {
  // Smooth scrolling for same-page navigation links only.
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', event => {
      const selector = anchor.getAttribute('href');
      const target = selector && document.querySelector(selector);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Reveal sections when they enter the viewport without hiding content by default.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('section').forEach(section => {
      section.classList.add('reveal-section');
      observer.observe(section);
    });
  }

  // Accommodation room selection and date controls.
  const roomTypeSelect = document.querySelector('#roomType');
  const selectedRoomLabels = document.querySelectorAll('[data-selected-room]');
  const checkInDateInput = document.querySelector('#checkInDate');
  const checkOutDateInput = document.querySelector('#checkOutDate');
  const roomFromQuery = new URLSearchParams(window.location.search).get('room');

  if (roomTypeSelect && roomFromQuery) {
    const matchingOption = Array.from(roomTypeSelect.options).find(option => option.value === roomFromQuery);
    if (matchingOption) roomTypeSelect.value = roomFromQuery;
  }

  const updateRoomLabels = () => {
    const currentRoom = roomTypeSelect?.value || 'Choose your preferred room';
    selectedRoomLabels.forEach(label => { label.textContent = currentRoom; });
  };
  updateRoomLabels();
  roomTypeSelect?.addEventListener('change', updateRoomLabels);

  if (checkInDateInput && checkOutDateInput) {
    const todayDate = new Date();
    const today = new Date(todayDate.getTime() - todayDate.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    checkInDateInput.min = today;
    checkOutDateInput.min = today;
    checkInDateInput.addEventListener('change', () => {
      checkOutDateInput.min = checkInDateInput.value || today;
      if (checkOutDateInput.value && checkOutDateInput.value <= checkInDateInput.value) {
        checkOutDateInput.value = '';
      }
    });
  }

  // Keep demo-only contact forms from navigating away.
  document.querySelectorAll('form[data-demo-form], .contact form').forEach(form => {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const feedback = form.querySelector('.form-feedback');
      const message = form.dataset.successMessage || 'Thank you for your message! We will get back to you soon.';
      if (feedback) feedback.textContent = message;
      else window.alert(message);
      form.reset();
    });
  });

  const footerText = document.querySelector('footer p');
  if (footerText) {
    footerText.innerHTML = `&copy; ${new Date().getFullYear()} Victoria Falls Transporters. All rights reserved.`;
  }

  // Do not conceal images before their load event; that can leave them invisible on error.
  document.querySelectorAll('img').forEach(img => {
    if (img.complete && img.naturalWidth > 0) img.classList.add('image-loaded');
    else img.addEventListener('load', () => img.classList.add('image-loaded'), { once: true });
  });
});
