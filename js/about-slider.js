const ABOUT_SLIDER_DELAY_MS = 4000;

function startAboutSlider() {
  const slider = document.getElementById('about-slider');
  if (!slider) {
    return;
  }

  const slides = slider.querySelectorAll('.about-slide');
  if (slides.length < 2) {
    return;
  }

  let currentIndex = 0;

  function showNextSlide() {
    slides[currentIndex].classList.remove('is-active');
    currentIndex = (currentIndex + 1) % slides.length;
    slides[currentIndex].classList.add('is-active');
  }

  let timerId = setInterval(showNextSlide, ABOUT_SLIDER_DELAY_MS);

  slider.addEventListener('click', function () {
    clearInterval(timerId);
    showNextSlide();
    timerId = setInterval(showNextSlide, ABOUT_SLIDER_DELAY_MS);
  });
}

document.addEventListener('DOMContentLoaded', function () {
  startAboutSlider();
});
