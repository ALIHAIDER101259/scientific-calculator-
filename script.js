const $ = id => document.getElementById(id);

// =====================================
// 1. APP NAVIGATION
// =====================================

const pageInfo = {
    calculator: {
        title: "Calculator",
        description: "Perform your calculations quickly and easily."
    },
    unit: {
        title: "Unit Converter",
        description: "Convert length, weight, temperature and more."
    },
    currency: {
        title: "Currency Converter",
        description: "Convert international currencies."
    },
    history: {
        title: "Calculation History",
        description: "View all your previous calculations."
    }
};

function showPage(page) {

    document.querySelectorAll(".page").forEach(section => {
        section.classList.remove("active");
    });

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    $(page + "Page").classList.add("active");

    $("pageTitle").textContent = pageInfo[page].title;
    $("pageDescription").textContent = pageInfo[page].description;

    if (page === "history") {
        fetchHistoryFromBackend();
    }
}

document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

document.querySelectorAll("[data-goto]").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.goto);
    });
});

// =====================================
// 2. THEME
// =====================================

function setTheme(theme) {

    document.body.classList.toggle("light", theme === "light");

    $("themeBtn").textContent = theme === "light" ? "☾" : "☀";

    localStorage.setItem("smartCalcTheme", theme);
}

$("themeBtn").addEventListener("click", () => {

    const nextTheme = document.body.classList.contains("light")
        ? "dark"
        : "light";

    setTheme(nextTheme);
});

setTheme(localStorage.getItem("smartCalcTheme") || "dark");

// =====================================
// 3. TOAST
// =====================================

let toastTimer;

function showToast(message) {

    const toast = $("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2200);
}

// =====================================
// 4. CALCULATOR
// =====================================

let currentExpression = "";
let previousResult = false;
let calculationLock = false;

function calculateMath(input) {

    const tokens = input.match(
        /\d*\.?\d+|[+\-*/()%]/g
    ) || [];

    if (!tokens.length || tokens.join("") !== input.replace(/\s/g, "")) {
        throw new Error("Invalid expression");
    }

    let position = 0;

    function parseExpression() {

        let value = parseTerm();

        while (
            tokens[position] === "+" ||
            tokens[position] === "-"
        ) {

            const operator = tokens[position++];

            const right = parseTerm();

            value = operator === "+"
                ? value + right
                : value - right;
        }

        return value;
    }

    function parseTerm() {

        let value = parseUnary();

        while (
            tokens[position] === "*" ||
            tokens[position] === "/"
        ) {

            const operator = tokens[position++];

            const right = parseUnary();

            if (operator === "/" && right === 0) {
                throw new Error("Cannot divide by zero");
            }

            value = operator === "*"
                ? value * right
                : value / right;
        }

        return value;
    }

    function parseUnary() {

        if (tokens[position] === "+") {
            position++;
            return parseUnary();
        }

        if (tokens[position] === "-") {
            position++;
            return -parseUnary();
        }

        return parsePrimary();
    }

    function parsePrimary() {

        let value;

        if (tokens[position] === "(") {

            position++;

            value = parseExpression();

            if (tokens[position] !== ")") {
                throw new Error("Missing closing bracket");
            }

            position++;

        } else {

            const token = tokens[position++];

            if (!token || !/^\d*\.?\d+$/.test(token)) {
                throw new Error("Invalid number");
            }

            value = Number(token);
        }

        while (tokens[position] === "%") {
            position++;
            value = value / 100;
        }

        return value;
    }

    const result = parseExpression();

    if (position !== tokens.length) {
        throw new Error("Invalid expression");
    }

    if (!Number.isFinite(result)) {
        throw new Error("Invalid result");
    }

    return Number(result.toPrecision(12));
}

function formatNumber(number) {

    return Number(number).toLocaleString("en-US", {
        maximumFractionDigits: 10
    });
}

function updateCalculator() {

    $("expression").textContent =
        currentExpression
            ? currentExpression
                .replaceAll("*", "×")
                .replaceAll("/", "÷")
            : "Ready to calculate";

    $("result").textContent =
        currentExpression || "0";

}

function addValue(value) {

    if (calculationLock) return;

    if (previousResult) {

        if (/^[0-9.]$/.test(value) || value === "(") {
            currentExpression = "";
        }

        previousResult = false;
    }

    if (currentExpression.length >= 100) {
        showToast("Maximum input length reached");
        return;
    }

    currentExpression += value;

    updateCalculator();
}

function clearCalculator() {

    currentExpression = "";
    previousResult = false;

    $("result").textContent = "0";
    $("expression").textContent = "Ready to calculate";
}

function deleteLast() {

    if (previousResult) {
        clearCalculator();
        return;
    }

    currentExpression = currentExpression.slice(0, -1);

    updateCalculator();
}

function toggleSign() {

    if (!currentExpression) return;

    if (previousResult) {
        currentExpression = "-" + currentExpression;
        previousResult = false;
    } else {
        currentExpression = "-(" + currentExpression + ")";
    }

    updateCalculator();
}

function calculate() {

    if (!currentExpression || calculationLock) return;

    calculationLock = true;

    try {

        const original = currentExpression;

        const result = calculateMath(original);

        currentExpression = String(result);

        previousResult = true;

        $("result").textContent = formatNumber(result);

        $("expression").textContent =
            original.replaceAll("*", "×").replaceAll("/", "÷") + " =";

        saveHistory(
            "Calculator",
            original,
            result
        );

    } catch (error) {

        showToast(error.message);

    } finally {

        setTimeout(() => {
            calculationLock = false;
        }, 250);

    }
}

document.querySelectorAll(".keypad button").forEach(button => {

    button.addEventListener("click", () => {

        const value = button.dataset.value;
        const action = button.dataset.action;

        if (value !== undefined) {
            addValue(value);
        }

        if (action === "clear") clearCalculator();
        if (action === "delete") deleteLast();
        if (action === "sign") toggleSign();
        if (action === "calculate") calculate();

    });

});

document.addEventListener("keydown", event => {

    if (
        event.target.tagName === "INPUT" ||
        event.target.tagName === "SELECT" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
    ) return;

    if (/^[0-9.]$/.test(event.key)) {
        addValue(event.key);
    }

    else if (["+", "-", "*", "/", "%", "(", ")"].includes(event.key)) {
        addValue(event.key);
    }

    else if (event.key === "Enter" || event.key === "=") {
        event.preventDefault();
        calculate();
    }

    else if (event.key === "Backspace") {
        deleteLast();
    }

    else if (event.key === "Escape") {
        clearCalculator();
    }

});

// =====================================
// 5. HISTORY (BACKEND SQLITE + LOCAL)
// =====================================

const API_BASE = "";

let history = [];

try {

    history = JSON.parse(
        localStorage.getItem("smartCalcHistory") || "[]"
    );

    if (!Array.isArray(history)) history = [];

} catch {

    history = [];

}

function normalizeHistoryRows(rows) {
    return (rows || []).map(row => ({
        id: row.id,
        type: row.type || "Calculator",
        expression: row.expression,
        result: String(row.result),
        date: row.created_at
            ? new Date(row.created_at).toLocaleString()
            : new Date().toLocaleString()
    }));
}

async function fetchHistoryFromBackend() {
    try {
        const res = await fetch(`${API_BASE}/api/history`);
        if (!res.ok) throw new Error("Failed to fetch history");

        const payload = await res.json();
        if (payload.success && Array.isArray(payload.data)) {
            history = normalizeHistoryRows(payload.data);
            localStorage.setItem("smartCalcHistory", JSON.stringify(history));
            renderHistory();
        }
    } catch (err) {
        console.error("Backend history fetch error:", err);
        renderHistory();
    }
}

async function saveHistory(type, expression, result) {

    const localItem = {

        id: Date.now() + Math.random(),

        type,

        expression,

        result: String(result),

        date: new Date().toLocaleString()

    };

    try {
        const res = await fetch(`${API_BASE}/api/history`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                type,
                expression,
                result: String(result)
            })
        });

        if (res.ok) {
            const saved = await res.json();
            localItem.id = saved.id || localItem.id;
        }
    } catch (err) {
        console.error("Backend history save error:", err);
    }

    history.unshift(localItem);

    history = history.slice(0, 100);

    localStorage.setItem(
        "smartCalcHistory",
        JSON.stringify(history)
    );

    renderHistory();
}

function renderHistory() {

    const list = $("historyList");

    list.innerHTML = "";

    $("historyCount").textContent = history.length;

    if (!history.length) {

        list.innerHTML = `
            <div class="empty-state">
                <span>◷</span>
                <h3>No History Yet</h3>
                <p>Your calculations will appear here.</p>
            </div>
        `;

        return;
    }

    history.forEach(item => {

        const card = document.createElement("div");

        card.className = "history-item";

        const top = document.createElement("div");
        top.className = "history-item-top";

        const type = document.createElement("span");
        type.className = "history-type";
        type.textContent = item.type;

        const date = document.createElement("span");
        date.className = "history-date";
        date.textContent = item.date;

        top.append(type, date);

        const expression = document.createElement("div");
        expression.className = "history-expression";
        expression.textContent = item.expression;

        const result = document.createElement("div");
        result.className = "history-result";
        result.textContent = item.result;

        const actions = document.createElement("div");
        actions.className = "history-actions";

        const reuse = document.createElement("button");
        reuse.textContent = "Use Result";

        reuse.addEventListener("click", () => {

            if (item.type === "Calculator") {

                currentExpression = item.result;
                previousResult = true;

                updateCalculator();

                showPage("calculator");

            } else {

                navigator.clipboard?.writeText(item.result)
                    .then(() => showToast("Result copied"))
                    .catch(() => showToast("Clipboard unavailable"));

            }

        });

        const remove = document.createElement("button");
        remove.textContent = "Delete";
        remove.className = "delete-history";

        remove.addEventListener("click", () => {

            history = history.filter(
                record => record.id !== item.id
            );

            localStorage.setItem(
                "smartCalcHistory",
                JSON.stringify(history)
            );

            renderHistory();

            showToast("History deleted");

        });

        actions.append(reuse, remove);

        card.append(top, expression, result, actions);

        list.appendChild(card);

    });

}

$("clearHistory").addEventListener("click", () => {

    if (!history.length) {
        showToast("History is already empty");
        return;
    }

    if (confirm("Do you want to delete all history?")) {

        history = [];

        localStorage.removeItem("smartCalcHistory");

        renderHistory();

        showToast("All history cleared");

    }

});

// =====================================
// 6. UNIT CONVERTER
// =====================================

const unitData = {

    length: {
        meter: ["Meter", 1],
        kilometer: ["Kilometer", 1000],
        centimeter: ["Centimeter", 0.01],
        millimeter: ["Millimeter", 0.001],
        mile: ["Mile", 1609.344],
        yard: ["Yard", 0.9144],
        foot: ["Foot", 0.3048],
        inch: ["Inch", 0.0254]
    },

    weight: {
        kilogram: ["Kilogram", 1],
        gram: ["Gram", 0.001],
        milligram: ["Milligram", 0.000001],
        pound: ["Pound", 0.45359237],
        ounce: ["Ounce", 0.028349523125],
        ton: ["Metric Ton", 1000]
    },

    area: {
        sqm: ["Square Meter", 1],
        sqkm: ["Square Kilometer", 1000000],
        sqcm: ["Square Centimeter", 0.0001],
        sqft: ["Square Foot", 0.09290304],
        acre: ["Acre", 4046.8564224],
        hectare: ["Hectare", 10000]
    },

    volume: {
        liter: ["Liter", 1],
        milliliter: ["Milliliter", 0.001],
        cubicmeter: ["Cubic Meter", 1000],
        gallon: ["US Gallon", 3.785411784],
        cup: ["US Cup", 0.2365882365],
        pint: ["US Pint", 0.473176473]
    },

    time: {
        second: ["Second", 1],
        minute: ["Minute", 60],
        hour: ["Hour", 3600],
        day: ["Day", 86400],
        week: ["Week", 604800],
        month: ["Average Month", 2629800],
        year: ["Average Year", 31557600]
    },

    temperature: {
        celsius: ["Celsius"],
        fahrenheit: ["Fahrenheit"],
        kelvin: ["Kelvin"]
    }

};

const unitCategory = $("unitCategory");
const unitFrom = $("unitFrom");
const unitTo = $("unitTo");

function populateUnits() {

    const category = unitCategory.value;

    const units = unitData[category];

    unitFrom.innerHTML = "";
    unitTo.innerHTML = "";

    Object.entries(units).forEach(([key, value]) => {

        const name = value[0];

        unitFrom.add(new Option(name, key));
        unitTo.add(new Option(name, key));

    });

    if (Object.keys(units).length > 1) {
        unitTo.selectedIndex = 1;
    }

    convertUnit();

}

function convertTemperature(value, from, to) {

    let celsius;

    if (from === "celsius") {
        celsius = value;
    }

    else if (from === "fahrenheit") {
        celsius = (value - 32) * 5 / 9;
    }

    else {
        celsius = value - 273.15;
    }

    if (to === "celsius") return celsius;

    if (to === "fahrenheit") {
        return celsius * 9 / 5 + 32;
    }

    return celsius + 273.15;

}

function convertUnit() {

    const amount = Number($("unitAmount").value);

    const category = unitCategory.value;

    const from = unitFrom.value;
    const to = unitTo.value;

    if ($("unitAmount").value.trim() === "" || !Number.isFinite(amount)) {
        showToast("Enter a valid amount");
        return;
    }

    let result;

    if (category === "temperature") {

        result = convertTemperature(amount, from, to);

    } else {

        const fromFactor = unitData[category][from][1];
        const toFactor = unitData[category][to][1];

        result = amount * fromFactor / toFactor;

    }

    result = Number(result.toPrecision(12));

    const formatted = formatNumber(result);

    const fromName = unitData[category][from][0];
    const toName = unitData[category][to][0];

    $("unitResult").textContent =
        formatted + " " + toName;

    $("unitDetails").textContent =
        `${formatNumber(amount)} ${fromName} = ${formatted} ${toName}`;

    saveHistory(
        "Unit Conversion",
        `${amount} ${fromName} → ${toName}`,
        `${formatted} ${toName}`
    );

}

unitCategory.addEventListener("change", populateUnits);

$("convertUnit").addEventListener("click", convertUnit);

$("unitAmount").addEventListener("input", () => {});

$("swapUnits").addEventListener("click", () => {

    const oldFrom = unitFrom.value;

    unitFrom.value = unitTo.value;
    unitTo.value = oldFrom;

    convertUnit();

});

populateUnits();

// =====================================
// 7. CURRENCY CONVERTER
// =====================================

const currencies = {

    USD: "US Dollar",
    PKR: "Pakistani Rupee",
    EUR: "Euro",
    GBP: "British Pound",
    SAR: "Saudi Riyal",
    AED: "UAE Dirham",
    INR: "Indian Rupee",
    CAD: "Canadian Dollar",
    AUD: "Australian Dollar",
    JPY: "Japanese Yen",
    CNY: "Chinese Yuan",
    CHF: "Swiss Franc",
    TRY: "Turkish Lira",
    SGD: "Singapore Dollar",
    MYR: "Malaysian Ringgit",
    BDT: "Bangladeshi Taka",
    NZD: "New Zealand Dollar",
    QAR: "Qatari Riyal",
    KWD: "Kuwaiti Dinar",
    OMR: "Omani Rial",
    BHD: "Bahraini Dinar",
    NOK: "Norwegian Krone",
    SEK: "Swedish Krona",
    DKK: "Danish Krone",
    THB: "Thai Baht",
    HKD: "Hong Kong Dollar",
    IDR: "Indonesian Rupiah",
    KRW: "South Korean Won",
    ZAR: "South African Rand",
    MXN: "Mexican Peso",
    BRL: "Brazilian Real",
    RUB: "Russian Ruble"

};

const currencyFrom = $("currencyFrom");
const currencyTo = $("currencyTo");

let exchangeRates = {};
let exchangeDates = {};
let currencyRequest = 0;

function populateCurrencies() {

    currencyFrom.innerHTML = "";
    currencyTo.innerHTML = "";

    Object.entries(currencies).forEach(([code, name]) => {

        const label = `${code} - ${name}`;

        currencyFrom.add(new Option(label, code));
        currencyTo.add(new Option(label, code));

    });

    currencyFrom.value = "USD";
    currencyTo.value = "PKR";

}

populateCurrencies();

async function getRates(base) {

    if (exchangeRates[base]) {
        return exchangeRates[base];
    }

    const response = await fetch(
        `https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`
    );

    if (!response.ok) {
        throw new Error("Exchange rate service unavailable");
    }

    const data = await response.json();

    if (data.result !== "success" || !data.rates) {
        throw new Error("Unable to retrieve exchange rates");
    }

    exchangeRates[base] = data.rates;
    exchangeDates[base] = data.time_last_update_utc || "Latest available update";

    return data.rates;

}

async function convertCurrency() {

    const requestId = ++currencyRequest;

    const amount = Number($("currencyAmount").value);

    const from = currencyFrom.value;
    const to = currencyTo.value;

    if ($("currencyAmount").value.trim() === "" ||
        !Number.isFinite(amount) || amount < 0) {

        showToast("Enter a valid positive amount");
        return;
    }

    const status = $("rateStatus");

    status.className = "rate-status";
    status.textContent = "Fetching latest available exchange rates...";

    $("currencyResult").textContent = "Loading...";
    $("currencyDetails").textContent = "Please wait.";

    try {

        const rates = await getRates(from);

        if (requestId !== currencyRequest) return;

        const rate = rates[to];

        if (typeof rate !== "number" || !Number.isFinite(rate)) {
            throw new Error("Selected currency is not available");
        }

        const result = amount * rate;

        const formatted = formatNumber(result);

        $("currencyResult").textContent =
            `${formatted} ${to}`;

        $("currencyDetails").textContent =
            `${formatNumber(amount)} ${from} = ${formatted} ${to} | Rate: 1 ${from} = ${rate} ${to}`;

        status.className = "rate-status success";

        status.textContent =
            "Rates loaded. Last provider update: " + exchangeDates[from];

        saveHistory(
            "Currency Conversion",
            `${amount} ${from} → ${to}`,
            `${formatted} ${to}`
        );

    } catch (error) {

        if (requestId !== currencyRequest) return;

        $("currencyResult").textContent = "--";

        $("currencyDetails").textContent = error.message;

        status.className = "rate-status error";

        status.textContent =
            "Could not load exchange rates. Check your internet connection and try again.";

    }

}

$("convertCurrency").addEventListener(
    "click",
    convertCurrency
);

$("swapCurrency").addEventListener("click", () => {

    const oldFrom = currencyFrom.value;

    currencyFrom.value = currencyTo.value;
    currencyTo.value = oldFrom;

    convertCurrency();

});

convertCurrency();

// =====================================
// 8. INITIALIZATION
// =====================================

fetchHistoryFromBackend();

showPage("calculator");