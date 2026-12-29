const form = document.getElementById("message-form");
const nameField = document.getElementById("name");
const messageField = document.getElementById("message");
const honeypotField = document.getElementById("website");
const charCount = document.getElementById("char-count");
const status = document.getElementById("form-status");
const submitButton = form.querySelector("button[type='submit']");
const buttonLabel = submitButton.querySelector(".button-label");
const formStartedAt = Date.now();

messageField.addEventListener("input", () => {
  charCount.textContent = `${messageField.value.length} / 2000`;
  if (status.textContent) clearStatus();
});
nameField.addEventListener("input", () => {
  if (status.textContent) clearStatus();
});

function clearStatus() {
  status.textContent = "";
  status.className = "form-status";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = nameField.value.trim();
  const message = messageField.value.trim();
  clearStatus();

  if (!name || !message) {
    status.textContent = !name && !message
      ? "Add your name and a message before sending."
      : !name
        ? "Please add your name, or a name you’d like me to use."
        : "Your note is empty. Write a little something first.";
    status.classList.add("error");
    (!name ? nameField : messageField).focus();
    return;
  }

  submitButton.disabled = true;
  buttonLabel.textContent = "Sending…";
  status.textContent = "Sending your note securely…";
  status.className = "form-status";

  try {
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        message,
        name,
        website: honeypotField.value,
        formStartedAt,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.error || "Your note could not be delivered. Please try again.");
    }

    form.reset();
    charCount.textContent = "0 / 2000";
    status.textContent = "Your note is on its way. Thank you for sharing it with me. ♥";
    status.classList.add("success");
  } catch (error) {
    status.textContent = `${error.message || "That didn’t go through."} Your note is still here.`;
    status.classList.add("error");
  } finally {
    submitButton.disabled = false;
    buttonLabel.textContent = "Send my note";
  }
});

const tour = document.getElementById("tour");
const tourTitle = document.getElementById("tour-title");
const tourDescription = document.getElementById("tour-description");
const tourProgress = [...document.querySelectorAll(".tour-progress span")];
const tourSteps = [
  { title: "Start with a name.", description: "Use your name or a nickname you’d like me to call you.", target: "tour-name" },
  { title: "Say what’s on your mind.", description: "Write a note, a thought, or a tiny confession. You can share up to 2,000 characters.", target: "tour-message" },
  { title: "Send it my way.", description: "Your name and note go straight to me. You’ll see a confirmation when it’s sent.", target: "tour-send" },
];
let tourStep = 0;
let previousFocus = null;
const tourCard = document.querySelector(".tour-card");

function positionTourCard() {
  if (tour.hidden) return;
  const step = tourSteps[tourStep];
  const target = document.getElementById(step.target);
  if (!target) return;

  const targetRect = target.getBoundingClientRect();
  const cardRect = tourCard.getBoundingClientRect();
  const inset = 16;
  const left = Math.min(
    Math.max(targetRect.left + targetRect.width / 2 - cardRect.width / 2, inset),
    window.innerWidth - cardRect.width - inset,
  );
  let top = targetRect.bottom + 14;
  let pointer = "up";

  if (top + cardRect.height > window.innerHeight - inset) {
    top = targetRect.top - cardRect.height - 14;
    pointer = "down";
  }

  tourCard.dataset.pointer = pointer;
  tourCard.style.left = `${left}px`;
  tourCard.style.top = `${Math.max(inset, top)}px`;
  tourCard.style.setProperty(
    "--pointer-x",
    `${Math.min(Math.max(targetRect.left + targetRect.width / 2 - left, 20), cardRect.width - 20)}px`,
  );
}

function focusTourTarget() {
  document.querySelectorAll(".tour-target").forEach((element) => element.classList.remove("tour-target"));
  const target = document.getElementById(tourSteps[tourStep].target);
  target?.classList.add("tour-target");
  target?.scrollIntoView({ block: "center" });
  window.requestAnimationFrame(positionTourCard);
}

function renderTourStep() {
  const step = tourSteps[tourStep];
  tourTitle.textContent = step.title;
  tourDescription.textContent = step.description;
  tourProgress.forEach((item, index) => item.classList.toggle("active", index <= tourStep));
  const nextLabel = tourStep === tourSteps.length - 1 ? "Got it" : "Next";
  document.querySelector("#next-tour").innerHTML = `${nextLabel} <span aria-hidden="true">${tourStep === tourSteps.length - 1 ? "✓" : "→"}</span>`;
  focusTourTarget();
}

function openTour() {
  previousFocus = document.activeElement;
  tourStep = 0;
  tour.hidden = false;
  renderTourStep();
  document.getElementById("tour-close").focus();
}

function closeTour() {
  tour.hidden = true;
  document.querySelectorAll(".tour-target").forEach((element) => element.classList.remove("tour-target"));
  if (previousFocus instanceof HTMLElement) previousFocus.focus();
}

document.getElementById("start-tour").addEventListener("click", openTour);
document.getElementById("tour-close").addEventListener("click", closeTour);
document.getElementById("skip-tour").addEventListener("click", closeTour);
document.getElementById("next-tour").addEventListener("click", () => {
  if (tourStep < tourSteps.length - 1) {
    tourStep += 1;
    renderTourStep();
  } else {
    closeTour();
  }
});
window.addEventListener("resize", positionTourCard);
window.addEventListener("scroll", positionTourCard, { passive: true });
tour.addEventListener("click", (event) => {
  if (event.target === tour) closeTour();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !tour.hidden) closeTour();
});

window.setTimeout(openTour, 700);
