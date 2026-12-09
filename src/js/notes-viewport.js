
(function () {
  const box = document.querySelector('.task-hot');
  const list = document.getElementById('taskList');
  const grid = document.getElementById('layoutCtl');
  if (!box || !list) return;
  let pending = 0;
  function update() {
    pending = 0;
    if (compactViewport()||document.body.classList.contains('drag-on')) return;
    const bottom = grid ? grid.getBoundingClientRect().top - 8 : window.innerHeight - 80;
    const available = Math.max(0, Math.floor(bottom - list.getBoundingClientRect().top));
    if (box.style.getPropertyValue('--notes-available-height') !== available + 'px') box.style.setProperty('--notes-available-height', available + 'px');
  }
  function schedule() { if (!pending) pending = requestAnimationFrame(update); }
  new MutationObserver(schedule).observe(box, {attributes:true, attributeFilter:['class','style']});
  new MutationObserver(schedule).observe(document.body, {attributes:true, attributeFilter:['class']});
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(schedule);
    observer.observe(box);
    const panel = box.querySelector('.task-panel');
    if (panel) observer.observe(panel);
  }
  window.addEventListener('resize', schedule);
  schedule();
})();
