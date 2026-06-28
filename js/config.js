const LINKS = {
  linkedin: '#', // <-- your LinkedIn URL
  github:   '#', // <-- your GitHub URL
  leetcode: '#'  // <-- your LeetCode URL
};

document.querySelectorAll('[data-link]').forEach(function(a) {
  const k = a.getAttribute('data-link');
  if (LINKS[k] && LINKS[k] !== '#') { a.href = LINKS[k]; a.target = '_blank'; }
});
