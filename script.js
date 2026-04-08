const rates = {
  standard: { title: "Стандарт", price: 220, note: "Будни и выходные, 24/7" },
  vip: { title: "VIP-комната", price: 350, note: "До 5 игроков, приватная зона" },
  console: { title: "Консоль", price: 260, note: "PS5 + OLED TV" }
};

const rateCards = document.getElementById("rateCards");
const zoneField = document.getElementById("zone");
const bookingDateField = document.getElementById("bookingDate");
const startTimeField = document.getElementById("startTime");
const endTimeField = document.getElementById("endTime");
const durationInfo = document.getElementById("durationInfo");
const snacksField = document.getElementById("snacks");
const totalPriceEl = document.getElementById("totalPrice");
const bookingForm = document.getElementById("bookingForm");
const formMessage = document.getElementById("formMessage");
const bookingsList = document.getElementById("bookingsList");
const freePlaces = document.getElementById("freePlaces");
const clubStatus = document.getElementById("clubStatus");

const BOOKINGS_KEY = "blackbyte_bookings";
const MAX_BOOKINGS = 6;

function formatCurrency(value) {
  return `${new Intl.NumberFormat("ru-RU").format(value)} ₽`;
}

function getTodayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseTimeToMinutes(value) {
  const [h, m] = value.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
  return h * 60 + m;
}

function formatDuration(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (minutes === 0) {
    return `${hours} ч`;
  }

  return `${hours} ч ${minutes} мин`;
}

function formatBookingDate(isoDate) {
  if (!isoDate || !isoDate.includes("-")) return isoDate || "";

  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}.${month}.${year}`;
}

function getDurationMinutes() {
  const startMinutes = parseTimeToMinutes(startTimeField.value);
  const endMinutes = parseTimeToMinutes(endTimeField.value);

  if (Number.isNaN(startMinutes) || Number.isNaN(endMinutes)) {
    return 0;
  }

  return endMinutes - startMinutes;
}

function renderRates() {
  const content = Object.entries(rates)
    .map(
      ([key, item]) => `
        <article data-zone="${key}">
          <h3>${item.title}</h3>
          <p class="rate-price">${formatCurrency(item.price)}/час</p>
          <p class="rate-meta">${item.note}</p>
        </article>
      `
    )
    .join("");

  rateCards.innerHTML = content;
}

function calcTotal() {
  const zone = zoneField.value;
  const durationMinutes = getDurationMinutes();

  if (durationMinutes <= 0) {
    durationInfo.textContent = "Длительность: укажи корректный интервал";
    totalPriceEl.textContent = "0 ₽";
    return 0;
  }

  const durationHours = durationMinutes / 60;
  const snacks = snacksField.checked ? 250 : 0;
  const base = Math.round(rates[zone].price * durationHours);
  const total = base + snacks;

  durationInfo.textContent = `Длительность: ${formatDuration(durationMinutes)}`;
  totalPriceEl.textContent = formatCurrency(total);
  return total;
}

function getBookings() {
  try {
    return JSON.parse(localStorage.getItem(BOOKINGS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveBookings(list) {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(list.slice(0, MAX_BOOKINGS)));
}

function renderBookings() {
  const bookings = getBookings();

  if (!bookings.length) {
    bookingsList.innerHTML = "<li>Пока нет заявок. Ты можешь быть первым.</li>";
    return;
  }

  bookingsList.innerHTML = bookings
    .map((b) => {
      const zoneTitle = rates[b.zone]?.title || b.zone || "Зона";
      const interval = b.date && b.startTime && b.endTime
        ? `${formatBookingDate(b.date)}, ${b.startTime} - ${b.endTime}`
        : "Дата и время не указаны";
      const durationText = b.durationMinutes
        ? formatDuration(b.durationMinutes)
        : b.hours
          ? `${b.hours} ч`
          : "";
      const createdText = b.createdAt || b.time || "";

      return `<li><strong>${b.name}</strong> · ${zoneTitle}<br />${interval}<br />${durationText} · ${formatCurrency(
        b.total || 0
      )}<br />${createdText}</li>`;
    })
    .join("");
}

function setLiveStatus() {
  const now = new Date();
  const hour = now.getHours();

  const isNightMode = hour >= 1 && hour < 7;
  clubStatus.textContent = isNightMode
    ? "Сейчас обычно спокойнее: свободных мест больше"
    : "Клуб работает в обычном режиме";

  const min = isNightMode ? 22 : 8;
  const max = isNightMode ? 40 : 24;
  const value = Math.floor(Math.random() * (max - min + 1)) + min;
  freePlaces.textContent = String(value);
}

bookingForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = document.getElementById("name").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const zone = zoneField.value;
  const bookingDate = bookingDateField.value;
  const startTime = startTimeField.value;
  const endTime = endTimeField.value;
  const durationMinutes = getDurationMinutes();
  const total = calcTotal();

  if (name.length < 2) {
    formMessage.textContent = "Имя должно быть не короче 2 символов.";
    formMessage.className = "form-message error";
    return;
  }

  if (phone.length < 6) {
    formMessage.textContent = "Проверь номер телефона.";
    formMessage.className = "form-message error";
    return;
  }

  if (!bookingDate) {
    formMessage.textContent = "Выбери дату бронирования.";
    formMessage.className = "form-message error";
    return;
  }

  if (!startTime || !endTime || durationMinutes <= 0) {
    formMessage.textContent = "Проверь время: 'до' должно быть позже 'с'.";
    formMessage.className = "form-message error";
    return;
  }

  const booking = {
    name,
    phone,
    zone,
    date: bookingDate,
    startTime,
    endTime,
    durationMinutes,
    total,
    createdAt: new Date().toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    })
  };

  const bookings = [booking, ...getBookings()];
  saveBookings(bookings);
  renderBookings();

  formMessage.textContent = "Заявка отправлена. Мы свяжемся с тобой в ближайшее время.";
  formMessage.className = "form-message ok";
  bookingForm.reset();
  bookingDateField.value = getTodayISO();
  startTimeField.value = "12:00";
  endTimeField.value = "14:00";
  calcTotal();
});

[zoneField, bookingDateField, startTimeField, endTimeField, snacksField].forEach((field) => {
  field.addEventListener("input", calcTotal);
  field.addEventListener("change", calcTotal);
});

bookingDateField.min = getTodayISO();
bookingDateField.value = getTodayISO();
renderRates();
calcTotal();
renderBookings();
setLiveStatus();
setInterval(setLiveStatus, 25000);
