// === DOM Elements ===
const searchInput = document.getElementById("search");
const searchForm = document.querySelector(".search-form");
const weatherMain = document.querySelector(".weather-main");
const weatherContainer = document.querySelector(".weather-container");
const locationBtn = document.querySelector(".location-btn");
const otherCitiesContainer = document.querySelector(".cities-grid");
const toggleCitiesBtn = document.querySelector(".toggle-cities-btn");

// handle placeholder content
  function updatePlaceholder() {
    if (window.innerWidth <= 600) {
      searchInput.placeholder = "Search city here...";
    } else {
      searchInput.placeholder = "Search for your preferred city...";
    }
  }

  // Run once on load
  updatePlaceholder();

  // Run whenever the window resizes
  window.addEventListener("resize", updatePlaceholder);



// === Global Variables ===
const WeatherApiKey = 'ce118444b00513991cf24927ad85f653';
let city = "Accra";
let weatherData = null;


// === Other Cities Data ===
const cityGroups = [
  ["London", "Paris", "Tokyo", "New York"],
  ["Madrid", "Berlin", "Rome", "Sydney"]
];
let showingFirstSet = true;

// === Weather Icons Map ===
const weatherIconMap = {
  Clear: "sun",
  Clouds: "cloud",
  Rain: "cloud-rain",
  Drizzle: "cloud-drizzle",
  Thunderstorm: "cloud-lightning",
  Snow: "snowflake",
  Mist: "wind",
  Smoke: "wind",
  Haze: "wind",
  Dust: "wind",
  Fog: "wind",
  Sand: "wind",
  Ash: "wind",
  Squall: "wind",
  Tornado: "tornado",
};

// === Fetch Weather for a City ===
async function fetchWeather(city) {
  const url = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&units=metric&appid=${WeatherApiKey}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.cod !== "200") throw new Error("City not found");
  return data;
}

// === Fetch and Render Main Weather ===
async function handleClick(e) {
  if (e) e.preventDefault();
  try {
    const data = await fetchWeather(city);
    const today = data.list[0];
    const icon = getWeatherIcon(today.weather[0].main);

    weatherData = {
      city: data.city.name,
      temp: today.main.temp.toFixed(1),
      description: today.weather[0].description,
      pressure: today.main.pressure,
      humidity: today.main.humidity,
      visibility: (today.visibility / 1000).toFixed(1),
      icon,
      days: [
        { day: "Today", temp: averageTemp(data.list.slice(0, 8)) },
        { day: "Tomorrow", temp: averageTemp(data.list.slice(8, 16)) },
        { day: "Next Day", temp: averageTemp(data.list.slice(16, 24)) }
      ]
    };

    renderWeatherData(weatherData);
    lucide.createIcons(); // refresh icons
  } catch (err) {
    console.error(err);
    weatherMain.innerHTML = `<h1 class="weather-error-text">City not found</h1>`;
  }
}

// === Get Icon Based on Weather Condition ===
function getWeatherIcon(condition) {
  return weatherIconMap[condition] || "cloud";
}

// === Averages ===
function averageTemp(arr) {
  const temps = arr.map(i => i.main.temp);
  return (temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(1);
}

// === Render Main City Weather ===
function renderWeatherData(data) {
  weatherMain.innerHTML = `
    <h1 class="city-name">${data.city}</h1>
    <div class="weather-center">
      <h3 class="weather-condition">
        <i data-lucide="${data.icon}" class="weather-main-icon"></i>
        <p class="weather-description">${data.description}</p>
      </h3>
      <h1 class="weather-temp-display">
        <span class="weather-temp-value">${data.temp}</span>
        <span class="weather-temp-unit">°C</span>
      </h1>
      <div class="weather-details">
        <div class="weather-detail">
          <h3 class="weather-detail-label">pressure</h3>
          <h2 class="weather-detail-value">${data.pressure}mb</h2>
        </div>
        <div class="weather-detail">
          <h3 class="weather-detail-label">humidity</h3>
          <h2 class="weather-detail-value">${data.humidity}%</h2>
        </div>
        <div class="weather-detail">
          <h3 class="weather-detail-label">visibility</h3>
          <h2 class="weather-detail-value">${data.visibility}km</h2>
        </div>
      </div>
    </div>
  `;

  weatherContainer.innerHTML = `
    <h2 class="weather-title">Temperature Readings</h2>
    <div class="weather-days">
      ${data.days
        .map(
          d => `
        <div class="weather-day">
          <h3 class="weather-day-name">${d.day}</h3>
          <div class="weather-icon-box">
            <i data-lucide="${data.icon}" class="weather-icon"></i>
            <h2 class="weather-temp">${d.temp}°C</h2>
          </div>
        </div>
      `
        )
        .join("")}
    </div>
  `;
}

// === Current Location Fetch ===
async function fetchCurrentLocationWeather() {
  if (!navigator.geolocation) {
    alert("Geolocation not supported.");
    return;
  }

  navigator.geolocation.getCurrentPosition(async (position) => {
    const { latitude, longitude } = position.coords;
    try {
      const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&units=metric&appid=${WeatherApiKey}`;
      const res = await fetch(url);
      const data = await res.json();
      city = data.city.name;
      renderWeatherData({
        city,
        temp: data.list[0].main.temp.toFixed(1),
        description: data.list[0].weather[0].description,
        pressure: data.list[0].main.pressure,
        humidity: data.list[0].main.humidity,
        visibility: (data.list[0].visibility / 1000).toFixed(1),
        icon: getWeatherIcon(data.list[0].weather[0].main),
        days: [
          { day: "Today", temp: averageTemp(data.list.slice(0, 8)) },
          { day: "Tomorrow", temp: averageTemp(data.list.slice(8, 16)) },
          { day: "Next Day", temp: averageTemp(data.list.slice(16, 24)) }
        ]
      });
      lucide.createIcons();
    } catch (err) {
      console.error(err);
      weatherMain.innerHTML = `<h1 class="weather-error-text">Failed to get location weather</h1>`;
    }
  });
}

// === Other Cities Weather ===
async function loadOtherCities(cities) {
  otherCitiesContainer.innerHTML = `<p class="no-data-text">Loading weather data...</p>`;

  try {
    const results = await Promise.all(
      cities.map(async (cityName) => {
        const data = await fetchWeather(cityName);
        const icon = getWeatherIcon(data.list[0].weather[0].main);
        const description = data.list[0].weather[0].description;
        const temp = data.list[0].main.temp.toFixed(1);
        return { cityName, icon, description, temp };
      })
    );

    otherCitiesContainer.innerHTML = results
      .map(
        (c) => `
      <div class="city-card">
        <div class="city-card-header">
          <h1 class="other-city-name">${c.cityName}</h1>
          <i data-lucide="${c.icon}" class="city-icon"></i>
        </div>
        <div class="city-card-details">
          <h3>${c.description}</h3>
          <h1 class="city-temp">${c.temp}°C</h1>
        </div>
      </div>
    `
      )
      .join("");

    lucide.createIcons();
  } catch (err) {
    otherCitiesContainer.innerHTML = `<p class="no-data-text">Failed to load cities</p>`;
  }
}

// === Toggle Other Cities ===
toggleCitiesBtn.addEventListener("click", () => {
  showingFirstSet = !showingFirstSet;
  toggleCitiesBtn.textContent = showingFirstSet
    ? "Show New Cities"
    : "Show Previous Cities";
  loadOtherCities(showingFirstSet ? cityGroups[0] : cityGroups[1]);
});

// === Input Change and Form Submit ===
searchInput.addEventListener("input", (e) => (city = e.target.value));
searchForm.addEventListener("submit", handleClick);

// === Location Button ===
locationBtn.addEventListener("click", fetchCurrentLocationWeather);

// === Initial Load ===
handleClick();
loadOtherCities(cityGroups[0]);


// toggle between light and dark mode
const toggle = document.getElementById("themeToggle");
const statusText = document.getElementById("toggleStatus");

toggle.addEventListener("change", () => {
  if (toggle.checked) {
    document.body.classList.add("dark-mode");
    statusText.textContent = "Dark Mode";
  } else {
    document.body.classList.remove("dark-mode");
    statusText.textContent = "Light Mode";
  }
});
