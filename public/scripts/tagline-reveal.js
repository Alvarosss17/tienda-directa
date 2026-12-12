const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const words = entry.target.querySelectorAll('.tagline-word');
      words.forEach((word, i) => {
        setTimeout(() => word.classList.add('visible'), i * 150);
      });
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.3 });

document.addEventListener('DOMContentLoaded', () => {
  const tagline = document.getElementById('tagline-title');
  if (tagline) observer.observe(tagline);
});
