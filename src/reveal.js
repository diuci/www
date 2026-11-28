(function () {
  document.documentElement.classList.add('js')
  var elements = document.querySelectorAll('.rv')
  if (!('IntersectionObserver' in window)) {
    elements.forEach(function (element) { element.classList.add('in') })
    return
  }
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in')
        observer.unobserve(entry.target)
      }
    })
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
  elements.forEach(function (element) { observer.observe(element) })
})()
