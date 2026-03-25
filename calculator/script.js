(function () {
  const display = document.getElementById("display");
  const expressionEl = document.getElementById("expression");
  const keys = document.getElementById("keys");

  let displayValue = "0";
  let firstOperand = null;
  let operator = null;
  let waitingForSecondOperand = false;

  const MAX_DIGITS = 12;

  function formatForDisplay(internal) {
    if (internal === "Error" || internal === "Infinity") return internal === "Infinity" ? "∞" : internal;
    const n = Number(internal);
    if (!Number.isFinite(n)) return internal;
    const s = String(internal);
    if (s.length <= MAX_DIGITS) return s.replace(".", ",");
    return n
      .toExponential(5)
      .replace(".", ",")
      .replace("e", "e");
  }

  function updateDisplay() {
    display.textContent = formatForDisplay(displayValue);
    if (firstOperand !== null && operator && waitingForSecondOperand) {
      const opSymbol = { "+": "+", "-": "−", "*": "×", "/": "÷" }[operator];
      const fo = String(firstOperand).replace(".", ",");
      expressionEl.textContent = `${fo} ${opSymbol}`;
    } else {
      expressionEl.textContent = "";
    }
  }

  function inputDigit(digit) {
    if (waitingForSecondOperand) {
      displayValue = digit;
      waitingForSecondOperand = false;
    } else if (displayValue === "0" && digit !== "0") {
      displayValue = digit;
    } else if (displayValue === "0" && digit === "0") {
      return;
    } else if (
      displayValue.replace(".", "").replace("-", "").length >= MAX_DIGITS
    ) {
      return;
    } else {
      displayValue += digit;
    }
    updateDisplay();
  }

  function inputDecimal() {
    if (waitingForSecondOperand) {
      displayValue = "0.";
      waitingForSecondOperand = false;
      updateDisplay();
      return;
    }
    if (displayValue.includes(".")) return;
    displayValue += ".";
    updateDisplay();
  }

  function parseDisplay() {
    return parseFloat(displayValue);
  }

  function calculate(a, b, op) {
    switch (op) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "*":
        return a * b;
      case "/":
        return b === 0 ? null : a / b;
      default:
        return b;
    }
  }

  function stripNumber(n) {
    if (!Number.isFinite(n)) return String(n);
    const rounded = Number(n.toPrecision(12));
    const s = String(rounded);
    if (s.includes("e") || s.includes("E")) return s;
    if (Number.isInteger(rounded)) return String(rounded);
    return s.replace(/(\.\d*?[1-9])0+$/, "$1").replace(/\.$/, "") || "0";
  }

  function handleOperator(nextOp) {
    const input = parseDisplay();
    if (Number.isNaN(input) && displayValue !== "Error") return;
    if (displayValue === "Error") return;

    if (firstOperand === null || operator === null) {
      firstOperand = input;
    } else if (!waitingForSecondOperand) {
      const result = calculate(firstOperand, input, operator);
      if (result === null) {
        displayValue = "Error";
        resetStatePartial();
        updateDisplay();
        return;
      }
      displayValue = stripNumber(result);
      firstOperand = parseFloat(displayValue);
    }
    waitingForSecondOperand = true;
    operator = nextOp;
    updateDisplay();
  }

  function handleEquals() {
    if (operator === null || firstOperand === null) return;
    const input = parseDisplay();
    if (Number.isNaN(input)) return;
    const result = calculate(firstOperand, input, operator);
    if (result === null) {
      displayValue = "Error";
    } else {
      displayValue = stripNumber(result);
    }
    firstOperand = null;
    operator = null;
    waitingForSecondOperand = true;
    updateDisplay();
  }

  function resetStatePartial() {
    firstOperand = null;
    operator = null;
    waitingForSecondOperand = false;
  }

  function clearAll() {
    displayValue = "0";
    resetStatePartial();
    updateDisplay();
  }

  function toggleSign() {
    if (displayValue === "Error") return;
    if (displayValue.startsWith("-")) {
      displayValue = displayValue.slice(1);
    } else if (displayValue !== "0") {
      displayValue = "-" + displayValue;
    }
    updateDisplay();
  }

  function percent() {
    if (displayValue === "Error") return;
    const n = parseDisplay() / 100;
    displayValue = stripNumber(n);
    updateDisplay();
  }

  keys.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const digit = btn.dataset.digit;
    const action = btn.dataset.action;
    const value = btn.dataset.value;

    if (digit !== undefined) {
      inputDigit(digit);
      return;
    }

    if (action === "decimal") {
      inputDecimal();
      return;
    }

    if (action === "operator" && value) {
      handleOperator(value);
      return;
    }

    if (action === "equals") {
      handleEquals();
      return;
    }

    if (action === "clear") {
      clearAll();
      return;
    }

    if (action === "sign") {
      toggleSign();
      return;
    }

    if (action === "percent") {
      percent();
      return;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key >= "0" && e.key <= "9") {
      e.preventDefault();
      inputDigit(e.key);
      return;
    }
    if (e.key === "," || e.key === "." || e.code === "NumpadDecimal") {
      e.preventDefault();
      inputDecimal();
      return;
    }
    if (e.key === "+" || e.key === "*" || e.key === "/") {
      e.preventDefault();
      const map = { "+": "+", "*": "*", "/": "/" };
      handleOperator(map[e.key]);
      return;
    }
    if (e.key === "-") {
      e.preventDefault();
      handleOperator("-");
      return;
    }
    if (e.key === "Enter" || e.key === "=") {
      e.preventDefault();
      handleEquals();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      clearAll();
      return;
    }
  });

  updateDisplay();
})();
