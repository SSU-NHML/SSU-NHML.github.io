const researchPicker = document.querySelector("[data-research-picker]");
const researchOptions = [...researchPicker.querySelectorAll("[data-research-option]")];
const researchTitles = [...researchPicker.querySelectorAll("[data-research-title]")];
let touchPreview = null;

function selectResearchTopic(index) {
  researchOptions.forEach((option, position) => {
    option.classList.toggle("is-active", position === index);
    researchTitles[position].classList.toggle("is-active", position === index);
  });
}

researchOptions.forEach((option, index) => {
  option.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse" || event.pointerType === "pen") {
      touchPreview = null;
      selectResearchTopic(index);
    }
  });
  option.addEventListener("focus", () => selectResearchTopic(index));
  option.addEventListener("click", event => {
    selectResearchTopic(index);
    if (event.pointerType === "touch" && touchPreview !== option) {
      event.preventDefault();
      touchPreview = option;
    }
  });
});

researchPicker.addEventListener("pointerleave", event => {
  if (event.pointerType === "touch") return;
  const focusedIndex = researchOptions.findIndex(option => option.matches(":focus-visible"));
  selectResearchTopic(Math.max(focusedIndex, 0));
});

researchPicker.addEventListener("focusout", event => {
  if (!researchPicker.contains(event.relatedTarget) && !researchPicker.matches(":hover")) {
    touchPreview = null;
    selectResearchTopic(0);
  }
});
