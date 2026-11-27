// Service selection is stored for the next step in sessionStorage.
let selectedServices = [];
try {
  const stored = JSON.parse(sessionStorage.getItem('selectedServices') || '[]');
  selectedServices = Array.isArray(stored) ? stored.filter(service => service && service.name).map(service => ({
    name: String(service.name),
    price: Number(service.price ?? service.unitPrice ?? 0)
  })) : [];
} catch {
  selectedServices = [];
}

function saveState() {
  sessionStorage.setItem('selectedServices', JSON.stringify(selectedServices));
  sessionStorage.setItem('totalPrice', String(getTotalPrice()));
}

function getTotalPrice() {
  return selectedServices.reduce((sum, service) => sum + (Number(service.price) || 0), 0);
}

function updateSummary() {
  const summary = document.getElementById('booking-summary');
  const total = document.getElementById('total-price');
  if (!summary || !total) return;

  summary.replaceChildren();
  selectedServices.forEach(service => {
    const li = document.createElement('li');
    li.textContent = `${service.name} - $${Number(service.price).toFixed(2)}`;
    summary.appendChild(li);
  });
  total.textContent = `$${getTotalPrice().toFixed(2)}`;
}

document.querySelectorAll('.service-item.selectable').forEach(item => {
  const checkbox = item.querySelector('.service-checkbox');
  if (!checkbox) return;
  const name = checkbox.dataset.name;
  const price = Number(checkbox.dataset.price || 0);

  const syncSelection = () => {
    if (checkbox.checked) {
      if (!selectedServices.some(service => service.name === name)) selectedServices.push({ name, price });
      item.classList.add('selected');
    } else {
      selectedServices = selectedServices.filter(service => service.name !== name);
      item.classList.remove('selected');
    }
    updateSummary();
    saveState();
  };

  checkbox.checked = selectedServices.some(service => service.name === name);
  item.classList.toggle('selected', checkbox.checked);

  item.addEventListener('click', event => {
    if (event.target === checkbox || event.target.closest('a, button, label')) return;
    checkbox.checked = !checkbox.checked;
    syncSelection();
  });
  checkbox.addEventListener('change', syncSelection);
});

updateSummary();

document.getElementById('proceedBtn')?.addEventListener('click', () => {
  if (!selectedServices.length) {
    window.alert('Please select at least one service to proceed.');
    return;
  }
  saveState();
  window.location.href = 'booking-confirmation.html';
});
